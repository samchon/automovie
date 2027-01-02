import type {
  IAutoMovieEnvironmentRoomViews,
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMovieRoutePlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { pathNode } from "../path-tree/pathNode";
import { preparePhysicalShapeSpan } from "../physical-shape/ray/preparePhysicalShapeSpan";
import { prepareReadShapeSupport } from "../physical-shape/support/prepareReadShapeSupport";
import { planRoute } from "../route-plan/planRoute";
import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";
import { environmentFrame } from "./environmentFrame";
import { environmentLayout } from "./environmentLayout";
import { environmentReport } from "./environmentReport";
import { environmentScene } from "./environmentScene";
import { placedModelPath } from "./placedModelPath";
import { roomViews } from "./roomViews";
import { scalePhysicalShape } from "./scalePhysicalShape";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;
const ONE = { x: 1, y: 1, z: 1 } as const;
const FINISH = { color: "#778866" } as const;

interface ITreeModelOptions {
  readonly id: string;
  readonly trunkRadius?: number;
  readonly trunkHeight?: number;
  readonly crownWidth?: number;
  readonly crownHeight?: number;
  readonly onPartsRead?: () => void;
}

/** Build a tree model with explicit trunk capsule and crown box solids and optional mesh-read counting. */
function makeTreeModel(options: ITreeModelOptions): {
  readonly ref: { readonly type: "reference"; readonly target: "model"; readonly id: string };
  readonly model: IEnvironmentInput.IModel;
} {
  const {
    id,
    trunkRadius = 0.25,
    trunkHeight = 2.0,
    crownWidth = 1.6,
    crownHeight = 1.6,
    onPartsRead,
  } = options;
  const rawParts: readonly IAutoMovieModelPart[] = [
    {
      id: "trunk",
      name: null,
      material: null,
      attachedBone: null,
      geometry: {
        type: "primitive",
        shape: { type: "box", width: trunkRadius * 2, height: trunkHeight, depth: trunkRadius * 2 },
      },
      transform: { translation: { x: 0, y: trunkHeight / 2, z: 0 }, rotation: IDENTITY, scale: ONE },
    },
    {
      id: "crown",
      name: null,
      material: null,
      attachedBone: null,
      geometry: {
        type: "primitive",
        shape: { type: "box", width: crownWidth, height: crownHeight, depth: crownWidth },
      },
      transform: {
        translation: { x: 0, y: trunkHeight + crownHeight / 2, z: 0 },
        rotation: IDENTITY,
        scale: ONE,
      },
    },
  ];
  const parts: readonly IAutoMovieModelPart[] = onPartsRead
    ? new Proxy(rawParts, {
        get(target, prop, receiver) {
          if (prop === Symbol.iterator) {
            onPartsRead();
          }
          return Reflect.get(target, prop, receiver);
        },
      })
    : rawParts;
  const trunkSolid: IAutoMoviePhysicalShape = {
    id: "trunk",
    kind: "capsule",
    material: "wood",
    radius: trunkRadius,
    halfLength: Math.max(0, trunkHeight / 2 - trunkRadius),
    transform: { position: { x: 0, y: trunkHeight / 2, z: 0 }, rotation: IDENTITY },
  };
  const crownSolid: IAutoMoviePhysicalShape = {
    id: "crown",
    kind: "box",
    material: "foliage",
    halfExtents: { x: crownWidth / 2, y: crownHeight / 2, z: crownWidth / 2 },
    transform: { position: { x: 0, y: trunkHeight + crownHeight / 2, z: 0 }, rotation: IDENTITY },
  };
  const scene = { id, name: id, parts, materials: [], affordances: [] };
  const model = {
    publication: {
      key: `pub:${id}`,
      model: {
        id,
        name: id,
        parts: [{ id: "trunk" }, { id: "crown" }],
        surfaces: { trunk: "wood", crown: "foliage" },
        material: "wood",
        affordances: [],
        dimensions: { dbh: trunkRadius * 2, height: trunkHeight + crownHeight },
        provenance: { units: { dbh: "m", height: "m" } },
      },
    },
    scene,
    fixed: ["trunk", "crown"],
    joints: [],
    laws: [],
    solids: { trunk: [trunkSolid], crown: [crownSolid] },
  } as unknown as IEnvironmentInput.IModel;
  return {
    ref: { type: "reference", target: "model", id },
    model,
  };
}

function layTerrain(
  entries: IEnvironmentInput["source"]["entries"],
  models: IEnvironmentInput["models"],
  seed: number = 17,
  namespace?: { readonly id: string; readonly path: readonly string[] },
): { readonly state: IEnvironmentState; readonly faults: readonly EnvironmentFault[] } {
  const faults: EnvironmentFault[] = [];
  const state: IEnvironmentState = environmentLayout(
    { source: { type: "environment", id: "park", seed, entries }, scope: [], models },
    digestTestContent,
    (fault) => {
      faults.push(fault);
    },
    false,
    namespace,
  );
  return { state, faults };
}

describe("terrainPlantings D1 (#8787)", () => {
  test("matches a stretched crown in collision and clearance", () => {
    const sphere = { id: "crown", material: "leaves", kind: "sphere", radius: 1, transform: environmentFrame() } as const;
    for (const y of [2, 0.5, 1]) {
      const shape = scalePhysicalShape(sphere, { x: 1, y, z: 1 });
      if (y === 1) {
        assert.equal(shape, sphere);
        continue;
      }
      assert.ok(shape.kind === "hull");
      assert.ok(shape.affineCapsule);
      const read = prepareReadShapeSupport(shape)({
        centre: sphere.transform.position, rotation: IDENTITY, inverse: IDENTITY,
      });
      const cast = preparePhysicalShapeSpan(shape);
      const along = { x: 0, y: 0, z: 1 };
      assert.equal(cast({ x: 1.000001, y: 0, z: -2 }, along), undefined);
      if (y === 2) assert.equal(cast({ x: 0.95, y: 1, z: -2 }, along), undefined);
      else {
        const span = cast({ x: 0.9, y: 0.2, z: -2 }, along)!;
        assert.ok(Math.abs(span.enter - (2 - Math.sqrt(0.03))) < 1e-12);
        assert.ok(span.leave > 2);
        assert.ok(Math.abs(span.normal.x / span.normal.y - 0.9 / 0.8) < 1e-12);
      }
      for (const [x, v, z] of [[1, 0, 0], [0.95, 0.25, 0], [0.9, 0.8, 0], [1, 1, 1]] as const) {
        const support = Math.max(...shape.points.map((p) => p.x * x + p.y * v + p.z * z));
        const exact = Math.sqrt(x * x + y * y * v * v + z * z);
        const p = read({ x, y: v, z });
        assert.ok(Math.abs(p.x * x + p.y * v + p.z * z - exact) < 1e-12);
        assert.ok(support >= exact);
        assert.ok(support - exact <= shape.affineCapsule.excess * Math.sqrt(x * x + v * v + z * z));
        if (y === 0.5) assert.ok(support > 0.9 * x + 0.2 * v);
        if (y === 2 && x === 0.95) assert.ok(support < 0.95 * x + v);
      }
    }
    const inclined = scalePhysicalShape({
      ...sphere, kind: "capsule", halfLength: 1,
      transform: { ...sphere.transform, rotation: { x: 0, y: 0, z: 0.5, w: Math.sqrt(0.75) } },
    }, { x: 1, y: 2, z: 1 });
    const axisHit = preparePhysicalShapeSpan(inclined)(
      { x: -Math.sqrt(0.75) / 2, y: 0.5, z: -2 }, { x: 0, y: 0, z: 1 });
    assert.ok(axisHit && Math.abs(axisHit.enter - 1) < 1e-12);
    const uniform = scalePhysicalShape(sphere, { x: 2, y: 2, z: 2 });
    assert.ok(uniform.kind === "sphere" && uniform.radius === 2);

    const oak = makeTreeModel({ id: "oak" });
    const models: IEnvironmentInput["models"] = { next: new Map() };
    pathNode(models, placedModelPath("land", oak.ref)).value = {
      ...oak.model, solids: { ...oak.model.solids, crown: [sphere] },
    };
    const snapshots = [2, 0.5, 2].map((y) => {
      const { state } = layTerrain([{ type: "place", id: "land", content: {
        type: "terrain", width: 20, depth: 20, tolerance: 0.01,
        relief: { type: "plane" }, finish: FINISH,
        plantings: [{ id: "grove", count: 1,
          area: { type: "rectangle", x: 1, z: 1, width: 18, depth: 18 },
          species: [{ id: "oak", model: oak.ref, trunk: 1, height: { least: y, most: y } }],
        }],
      } }], models);
      const plant = state.instances[0]!.transforms[0]!;
      const owner = state.layout.placements.find((p) => p.path.at(-1) === plant.id)!;
      const crown = state.collisions.find((s) => s.entryId === owner.id && s.partId === "crown")!;
      assert.ok(crown.geometry.kind === "hull");
      assert.deepEqual(crown.geometry.affineCapsule?.radii, plant.scale);
      assert.equal(plant.scale?.y, y);
      return crown;
    });
    assert.equal(snapshots[0]!.id, snapshots[1]!.id);
    assert.deepEqual(snapshots[0], snapshots[2]);
  });

  test("reports fractional counts without rounding the supplied request", () => {
    const oak = makeTreeModel({ id: "oak" });
    const models: IEnvironmentInput["models"] = { next: new Map() };
    pathNode(models, placedModelPath("land", oak.ref)).value = oak.model;
    const row = {
      area: { type: "rectangle", x: 1, z: 1, width: 18, depth: 18 },
      lean: { most: 60, toward: 0 },
      species: [{ id: "oak", model: oak.ref, trunk: 1 }],
    } as const;
    const { state, faults } = layTerrain([{ type: "place", id: "land", content: {
      type: "terrain", width: 20, depth: 20, tolerance: 0.01,
      relief: { type: "plane" }, finish: FINISH,
      plantings: [
        ...[1.5, 0, -1].map((count) => ({ ...row, count, id: String(count) })),
        { ...row, id: "all" }, { ...row, id: "two", count: 2 },
      ],
    } }], models);
    assert.deepEqual(faults.map((f) => [f.segments.at(-1), f.measured]), [
      ["count", 1.5], ["count", 0], ["count", -1],
    ]);
    assert.deepEqual(state.instances.map((s) => s.path.at(-1)), ["all", "two"]);
    assert.equal(state.instances[1]!.transforms.length, 2);
    const sites = state.instances[0]!.transforms;
    assert.ok(sites.length > 2);
    for (const [i, a] of sites.entries()) for (const b of sites.slice(i + 1)) {
      const dx = a.translation.x - b.translation.x;
      const dz = a.translation.z - b.translation.z;
      const radius = ({ rotation: q }: typeof a): number => 0.5 / (1 - 2 * (q.x * q.x + q.z * q.z));
      assert.ok(Math.sqrt(dx * dx + dz * dz) >= radius(a) + radius(b));
    }
  });
  test("publishes ten distinct plant addresses to instances, placements, contact index, route and single-plant replacement", () => {
    const oak = makeTreeModel({ id: "oak", trunkRadius: 0.4, trunkHeight: 2.0 });
    const models: IEnvironmentInput["models"] = { next: new Map() };
    pathNode(models, placedModelPath("land", oak.ref)).value = oak.model;

    const { state, faults } = layTerrain(
      [
        {
          type: "place",
          id: "land",
          content: {
            type: "terrain",
            width: 40,
            depth: 40,
            tolerance: 0.01,
            finish: FINISH,
            relief: { type: "plane" },
            plantings: [
              {
                id: "grove",
                area: { type: "rectangle", x: 4, z: 4, width: 32, depth: 32 },
                spacing: 4,
                count: 10,
                variation: 1,
                species: [
                  {
                    id: "oak",
                    model: oak.ref,
                    trunk: 0.8,
                    width: { least: 0.9, most: 1.3 },
                    height: { least: 0.9, most: 1.4 },
                  },
                ],
              },
            ],
          },
        },
      ],
      models,
    );
    assert.deepEqual(faults, []);
    assert.equal(state.instances.length, 1);
    const [set] = state.instances;
    assert.deepEqual(set!.path, ["land", "plantings", "grove"]);
    assert.equal(set!.transforms.length, 10);

    const addresses: readonly string[] = set!.transforms.map(
      (item) => `${set!.path.join("/")}/${item.id}`,
    );
    assert.equal(new Set(addresses).size, 10);

    // Every plant has a matching placement, anchored trunk & crown collision shapes, and resting support report.
    const within = collisionIndex(state.collisions);
    for (const [idx, item] of set!.transforms.entries()) {
      const addr: string = addresses[idx]!;
      const placement = state.layout.placements.find((p) => p.id === addr);
      assert.ok(placement !== undefined, `missing placement for ${addr}`);
      assert.deepEqual(placement.path, ["land", "plantings", "grove", item.id]);
      assert.deepEqual(placement.iterations, []);
      assert.ok(placement.bounds !== null);

      const trunkProbe = {
        min: { x: item.translation.x - 0.05, y: 0.5, z: item.translation.z - 0.05 },
        max: { x: item.translation.x + 0.05, y: 1.0, z: item.translation.z + 0.05 },
      };
      const hits = within(trunkProbe).filter((s) => s.entryId === addr);
      assert.ok(
        hits.some((s) => s.partId === "trunk"),
        `expected trunk collision shape at ${addr}`,
      );
      const crownShapes = state.collisions.filter((s) => s.entryId === addr && s.partId === "crown");
      assert.equal(crownShapes.length, 1);
      // Verify non-uniform scale applied to trunk radius (sx) and height (sy).
      const trunkShape = hits.find((s) => s.partId === "trunk")!;
      if (trunkShape.geometry.kind === "capsule") {
        const expectedRadius: number = 0.4 * (item.scale?.x ?? 1);
        assert.ok(
          Math.abs(trunkShape.geometry.radius - expectedRadius) <= 1e-9,
          `expected scaled trunk radius ${expectedRadius}, got ${trunkShape.geometry.radius}`,
        );
      }
    }

    // Distant box outside the terrain finds zero plant shapes.
    const distant = within({
      min: { x: 100, y: 0, z: 100 },
      max: { x: 110, y: 5, z: 110 },
    });
    assert.equal(distant.length, 0);

    // Support report accepts all 10 planted trees as resting on the terrain.
    const report = environmentReport(state);
    for (const addr of addresses) {
      const row = report.find((entry) => entry.node === addr);
      assert.ok(row !== undefined && row.status === "resting" && row.gap === 0, JSON.stringify(row));
    }

    // Route blocked directly at a tree trunk names that exact plant address, and replacing
    // that single plant clears only its spot while keeping the other 9 trees intact.
    const target = set!.transforms[0]!;
    const targetAddress: string = addresses[0]!;
    const walker: IAutoMovieRoutePlan.IBody = {
      shapes: [
        {
          id: "runner",
          material: "",
          kind: "capsule",
          radius: 0.3,
          halfLength: 0.55,
          transform: environmentFrame({ x: 0, y: 0.85, z: 0 }),
        },
      ],
      contacts: [{ x: 0, z: 0 }],
      turning: { radius: 0, courses: [0] },
      slope: 0.5,
      step: 0.2,
      gap: 0.1,
    };
    const sceneAll = environmentScene(state, 0, new Map());
    const hitStart = planRoute({
      scene: sceneAll,
      body: walker,
      spacing: 0.25,
      most: 64,
      from: { position: { x: target.translation.x, y: 0, z: target.translation.z } },
      to: { position: { x: target.translation.x + 1.5, y: 0, z: target.translation.z } },
    });
    assert.equal(hitStart.success, false);
    assert.ok(
      hitStart.errors.some((err) => err.solid !== null && err.solid.includes(targetAddress)),
      `expected route error naming ${targetAddress}, got ${JSON.stringify(hitStart.errors)}`,
    );

    // Replace only targetAddress with no rest solid (e.g. replaced by a staged tree moved away):
    // target spot becomes clear while the other 9 trees remain in the scene.
    const sceneReplaced = environmentScene(state, 0, new Map([[targetAddress, []]]));
    const remainingPlantEntries = new Set(
      sceneReplaced
        .filter((s) => s.entryId.startsWith("land/plantings/grove/"))
        .map((s) => s.entryId),
    );
    assert.equal(remainingPlantEntries.has(targetAddress), false);
    assert.equal(remainingPlantEntries.size, 9);
    const cleared = planRoute({
      scene: sceneReplaced,
      body: walker,
      spacing: 0.25,
      most: 128,
      from: { position: { x: target.translation.x, y: 0, z: target.translation.z } },
      to: { position: { x: target.translation.x + 0.5, y: 0, z: target.translation.z } },
    });
    assert.equal(cleared.success, true, JSON.stringify(cleared));
  });

  test("reads one prototype mesh per species at N and 2N plants, skips distant rooms, and occludes adjacent views", () => {
    const limits: IAutoMovieEnvironmentRoomViews.ILimits = {
      spacing: 0.5,
      reach: { minimum: 0.3, maximum: 8 },
      incidence: (75 * Math.PI) / 180,
      field: (35 * Math.PI) / 180,
      clearance: 0.25,
      candidates: 48,
    };

    // 1. Distant room reads zero plant meshes even with N=10 and 2N=20 planted trees.
    for (const count of [10, 20]) {
      let meshReads: number = 0;
      const pine = makeTreeModel({
        id: "pine",
        trunkRadius: 0.3,
        trunkHeight: 2,
        onPartsRead: () => {
          ++meshReads;
        },
      });
      const models: IEnvironmentInput["models"] = { next: new Map() };
      pathNode(models, placedModelPath("land", pine.ref)).value = pine.model;
      const { state, faults } = layTerrain(
        [
          {
            type: "place",
            id: "land",
            content: {
              type: "terrain",
              width: 50,
              depth: 50,
              tolerance: 0.01,
              finish: FINISH,
              relief: { type: "plane" },
              plantings: [
                {
                  id: "woods",
                  area: { type: "rectangle", x: 5, z: 5, width: 40, depth: 40 },
                  spacing: 4,
                  count,
                  species: [{ id: "pine", model: pine.ref, trunk: 0.6 }],
                },
              ],
            },
          },
          {
            type: "place",
            id: "cabin",
            place: { offset: { x: 100, y: 0, z: 100 } },
            content: {
              type: "building",
              wallThickness: 0.2,
              slabThickness: 0.1,
              finish: { color: "#ffffff" },
              levels: [
                {
                  id: "low",
                  height: 3,
                  rooms: [{ id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } }],
                },
              ],
            },
          },
        ],
        models,
      );
      assert.deepEqual(faults, []);
      assert.equal(state.instances[0]!.transforms.length, count);
      // Layout reads parts once for species extent; reset counter before roomViews.
      meshReads = 0;
      const views = roomViews(state, "park/cabin/low/hall", limits, (fault) => assert.fail(fault));
      assert.ok(views.views.length > 0);
      assert.equal(meshReads, 0, `distant room must read 0 plant meshes for count=${count}`);
    }

    // 2. Planted hedge inside a room's extent reads prototype mesh once across N=10 and 2N=20 bushes and occludes faces.
    const readCounts: number[] = [];
    for (const count of [10, 20]) {
      let meshReads: number = 0;
      const bush = makeTreeModel({
        id: "hedge",
        trunkRadius: 0.35,
        trunkHeight: 2.8,
        crownWidth: 0.8,
        crownHeight: 0.2,
        onPartsRead: () => {
          ++meshReads;
        },
      });
      const models: IEnvironmentInput["models"] = { next: new Map() };
      pathNode(models, placedModelPath("land", bush.ref)).value = bush.model;
      const { state, faults } = layTerrain(
        [
          {
            type: "place",
            id: "land",
            content: {
              type: "terrain",
              width: 20,
              depth: 20,
              tolerance: 0.01,
              finish: FINISH,
              relief: { type: "plane" },
              plantings: [
                {
                  id: "screen",
                  area: { type: "rectangle", x: 0.5, z: 0.5, width: 10, depth: 10 },
                  spacing: 1.2,
                  count,
                  species: [{ id: "hedge", model: bush.ref, trunk: 0.7 }],
                },
              ],
            },
          },
          {
            type: "place",
            id: "studio",
            content: {
              type: "building",
              wallThickness: 0.2,
              slabThickness: 0.1,
              finish: { color: "#ffffff" },
              levels: [
                {
                  id: "low",
                  height: 3,
                  rooms: [{ id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 10, depth: 10 } }],
                },
              ],
            },
          },
        ],
        models,
      );
      assert.deepEqual(faults, []);
      assert.equal(state.instances[0]!.transforms.length, count);
      meshReads = 0;
      const withHedge = roomViews(state, "park/studio/low/hall", limits, (fault) => assert.fail(fault));
      const withoutHedge = roomViews(
        { ...state, instances: [] },
        "park/studio/low/hall",
        limits,
        (fault) => assert.fail(fault),
      );
      readCounts.push(meshReads);
      assert.equal(meshReads, 1, `expected 1 prototype mesh read for count=${count}, got ${meshReads}`);
      // Control: with opaque bushes inside the room, readable face area drops relative to the empty room.
      assert.ok(
        withHedge.read < withoutHedge.read || withHedge.unread.length > withoutHedge.unread.length,
        `expected hedge to occlude room faces (with=${withHedge.read}, without=${withoutHedge.read})`,
      );
    }
    assert.deepEqual(readCounts, [1, 1]);
  });

  test("preserves nested space prefix in plant addresses and keeps valid species beside a faulty one", () => {
    const oak = makeTreeModel({ id: "oak", trunkRadius: 0.3, trunkHeight: 2.0 });
    const bad = makeTreeModel({ id: "bad", trunkRadius: 0.3, trunkHeight: 2.0 });
    const models: IEnvironmentInput["models"] = { next: new Map() };
    pathNode(models, placedModelPath("land", oak.ref)).value = oak.model;
    pathNode(models, placedModelPath("land", bad.ref)).value = bad.model;

    const { state, faults } = layTerrain(
      [
        {
          type: "place",
          id: "land",
          content: {
            type: "terrain",
            width: 30,
            depth: 30,
            tolerance: 0.01,
            finish: FINISH,
            relief: { type: "plane" },
            plantings: [
              {
                id: "copse",
                area: { type: "rectangle", x: 5, z: 5, width: 20, depth: 20 },
                spacing: 4,
                count: 3,
                species: [
                  { id: "bad", model: bad.ref, trunk: -1 },
                  { id: "oak", model: oak.ref, trunk: 0.6 },
                ],
              },
            ],
          },
        },
      ],
      models,
      21,
      { id: "world", path: ["estate"] },
    );
    assert.equal(faults.length, 1);
    assert.deepEqual(faults[0]!.segments, ["entries", "land", "content", "plantings", "copse", "species", "bad"]);
    assert.equal(state.instances.length, 1);
    assert.equal(state.instances[0]!.transforms.length, 3);
    for (const item of state.instances[0]!.transforms) {
      const expected: string = `estate/land/plantings/copse/${item.id}`;
      assert.ok(state.layout.placements.some((p) => p.id === expected), `missing nested placement ${expected}`);
      assert.ok(state.collisions.some((c) => c.entryId === expected && c.partId === "trunk"));
    }
  });

  test("keeps every other draw when a key goes", () => {
    // #8820: Removing one of 12 planted trees via an added exclusion hole leaves ALL surviving
    // draws (id, prototype, translation, rotation, scale) bit-for-bit identical!
    const oak = makeTreeModel({ id: "oak", trunkRadius: 0.4, trunkHeight: 2.0 });
    const models: IEnvironmentInput["models"] = { next: new Map() };
    pathNode(models, placedModelPath("land", oak.ref)).value = oak.model;

    const baseTerrain = {
      type: "terrain" as const,
      width: 40,
      depth: 40,
      tolerance: 0.01,
      finish: FINISH,
      relief: { type: "plane" as const },
      plantings: [
        {
          id: "row",
          area: { type: "rectangle" as const, x: 4, z: 4, width: 32, depth: 32 },
          spacing: 6,
          count: 12,
          variation: 1,
          species: [
            {
              id: "oak",
              model: oak.ref,
              trunk: 0.8,
              width: { least: 0.8, most: 1.3 },
              height: { least: 0.8, most: 1.4 },
            },
          ],
        },
      ],
    };

    const full = layTerrain([{ type: "place", id: "land", content: baseTerrain }], models, 31);
    assert.deepEqual(full.faults, []);
    const baseline = full.state.instances[0]!.transforms;
    assert.equal(baseline.length, 12);

    // Place a small exclusion hole directly on top of the 4th planted tree to remove ONLY that 1 key.
    const removed = baseline[3]!;
    const holeX: number = removed.translation.x;
    const holeZ: number = removed.translation.z;
    const pruned = layTerrain(
      [
        {
          type: "place",
          id: "land",
          content: {
            ...baseTerrain,
            holes: [
              {
                id: "excavation",
                outline: { type: "rectangle", x: holeX - 0.5, z: holeZ - 0.5, width: 1, depth: 1 },
              },
            ],
            plantings: [{ ...baseTerrain.plantings[0]!, count: 11 }],
          },
        },
      ],
      models,
      31,
    );
    assert.deepEqual(pruned.faults, []);
    const surviving = pruned.state.instances[0]!.transforms;
    assert.equal(surviving.length, 11);
    assert.equal(surviving.some((t) => t.id === removed.id), false);

    const byId = new Map(surviving.map((t) => [t.id, t]));
    assert.ok(surviving.some((item, index) => item.id !== String(index)));
    for (const item of surviving) {
      const path = [...pruned.state.instances[0]!.path, item.id];
      const row = pruned.state.layout.placements.find((p) => p.id === path.join("/"));
      assert.deepEqual(row?.path, path);
      assert.deepEqual(row?.iterations, []);
    }
    for (const item of baseline) {
      if (item.id === removed.id) continue;
      assert.deepEqual(byId.get(item.id), item);
    }
  });

  test("keeps distant plants after an exclusion", () => {
    // #8830 disposition measurement: adding a 2 m exclusion hole changes ZERO plants outside
    // 2 m across 20 seeds at both N (30x30) and 2N (60x30) parcel areas!
    const oak = makeTreeModel({ id: "oak", trunkRadius: 0.3, trunkHeight: 2.0 });
    const models: IEnvironmentInput["models"] = { next: new Map() };
    pathNode(models, placedModelPath("land", oak.ref)).value = oak.model;

    for (const width of [30, 60]) {
      let distantMovedTotal: number = 0;
      for (let seed: number = 1; seed <= 20; ++seed) {
        const area = { type: "rectangle" as const, x: 2, z: 2, width: width - 4, depth: 26 };
        const base = layTerrain(
          [{
            type: "place",
            id: "land",
            content: {
              type: "terrain",
              width,
              depth: 30,
              tolerance: 0.05,
              finish: FINISH,
              relief: { type: "plane" },
              plantings: [{
                id: "wood",
                area,
                spacing: 4,
                variation: 1,
                species: [{ id: "oak", model: oak.ref, trunk: 0.6 }],
              }],
            },
          }],
          models,
          seed,
        );
        const cx: number = width * 0.5;
        const cz: number = 15;
        const edited = layTerrain(
          [{
            type: "place",
            id: "land",
            content: {
              type: "terrain",
              width,
              depth: 30,
              tolerance: 0.05,
              finish: FINISH,
              relief: { type: "plane" },
              holes: [{ id: "clearing", outline: { type: "rectangle", x: cx - 1, z: cz - 1, width: 2, depth: 2 } }],
              plantings: [{
                id: "wood",
                area,
                spacing: 4,
                variation: 1,
                species: [{ id: "oak", model: oak.ref, trunk: 0.6 }],
              }],
            },
          }],
          models,
          seed,
        );
        const editedById = new Map(edited.state.instances[0]!.transforms.map((t) => [t.id, t]));
        for (const t of base.state.instances[0]!.transforms) {
          const dx: number = Math.max(0, Math.abs(t.translation.x - cx) - 1);
          const dz: number = Math.max(0, Math.abs(t.translation.z - cz) - 1);
          if (Math.sqrt(dx * dx + dz * dz) > 2) {
            const after = editedById.get(t.id);
            if (!after || JSON.stringify(after) !== JSON.stringify(t)) {
              ++distantMovedTotal;
            }
          }
        }
      }
      assert.equal(distantMovedTotal, 0);
    }
  });
});
