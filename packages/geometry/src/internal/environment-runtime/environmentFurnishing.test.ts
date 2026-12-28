import type {
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPiece,
  IAutoMovieModelPlace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { pathNode } from "../path-tree/pathNode";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentLayout } from "./environmentLayout";
import { outlineStations } from "./outlineStations";
import { placedModelPath } from "./placedModelPath";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const SCALE = { x: 1, y: 1, z: 1 };

function boxModel(
  id: string,
  size: readonly [number, number, number],
  options: {
    readonly bottomY?: number;
    readonly affordances?: readonly IAutoMovieModelPlace[];
  } = {},
): IEnvironmentInput.IModel {
  const [width, height, depth] = size;
  const bottomY: number = options.bottomY ?? 0;
  const parts = [{
    id: "body",
    name: null,
    material: null,
    attachedBone: null,
    geometry: { type: "primitive", shape: { type: "box", width, height, depth } },
    transform: { translation: { x: 0, y: bottomY + height / 2, z: 0 }, rotation: IDENTITY, scale: SCALE },
  }];
  return {
    publication: { key: id, model: { id, name: id, surfaces: {}, material: "wood", affordances: [] } },
    scene: { id, name: null, parts, materials: [], affordances: options.affordances ?? [] },
    fixed: [],
    joints: [],
    laws: [],
    solids: {},
  } as unknown as IEnvironmentInput.IModel;
}

function topSite(id: string, y: number, width: number, depth: number): IAutoMovieModelPlace {
  return {
    id,
    extent: null,
    width,
    depth,
    frame: { translation: { x: 0, y, z: 0 }, rotation: IDENTITY, scale: SCALE },
  } as unknown as IAutoMovieModelPlace;
}

function runFurnishing(
  content: IAutoMovieEnvironmentFurnishing,
  modelMap: Readonly<Record<string, IEnvironmentInput.IModel>>,
): { readonly state: ReturnType<typeof environmentLayout>; readonly faults: EnvironmentFault[] } {
  const models: IEnvironmentInput["models"] = { next: new Map() };
  for (const [id, model] of Object.entries(modelMap))
    pathNode(models, placedModelPath("room", { type: "reference", target: "model", id })).value = model;
  const faults: EnvironmentFault[] = [];
  const state = environmentLayout(
    {
      source: {
        type: "environment",
        id: "yard",
        entries: [{ type: "place", id: "room", content }],
      },
      scope: [],
      models,
    },
    digestTestContent,
    (fault) => { faults.push(fault); },
  );
  return { state, faults };
}

describe("environmentFurnishing", (): void => {
  test("exempts an on-piece only against its own qualified host, not an unrelated row instance of the same local name", (): void => {
    const tableRef = { type: "reference", target: "model", id: "table" } as const;
    const lampRef = { type: "reference", target: "model", id: "lamp" } as const;
    // Table is y in [0, 1] with top at y = 1. Lamp has box height 0.4 at y in [0, 0.4] (stands at [1, 1.4] on table).
    const table = boxModel("table", [1, 1, 1], { affordances: [topSite("top", 1, 1, 1)] });
    const lamp = boxModel("lamp", [0.4, 0.4, 0.4]);

    // Override booth-1/table at (0,0) y=0 and booth-2/table at (0,0) y=1.05:
    // booth-2/table (y in [1.05, 2.05]) misses booth-1/table ([0, 1]) but intersects booth-1/lamp ([1, 1.4]) by 0.35 m.
    const collision = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        rows: [{
          id: "booth",
          count: 2,
          aisle: 0.5,
          pieces: [
            { id: "table", model: tableRef, relation: { type: "at", at: { x: 0, z: 0 } } },
            { id: "lamp", model: lampRef, relation: { type: "on", piece: "table", site: "top" } },
          ],
        }],
        overrides: {
          "booth-1/table": { type: "at", at: { x: 0, z: 0 }, elevation: 0 },
          "booth-2/table": { type: "at", at: { x: 0, z: 0 }, elevation: 1.05 },
        },
      },
      { table, lamp },
    );
    assert.ok(
      collision.faults.some((f) => /overlaps/.test(f.message) && /booth-2\/table/.test(f.message) && /booth-1\/lamp/.test(f.message)),
      `Expected overlap between booth-2/table and booth-1/lamp, got: ${JSON.stringify(collision.faults.map((f) => f.message))}`,
    );

    // Positive control: a lamp whose solid dips into its own host table remains exempted on that host.
    const recessedTable = boxModel("table", [1, 1, 1], { affordances: [topSite("top", 0.9, 1, 1)] });
    const sameHost = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        rows: [{
          id: "booth",
          count: 2,
          aisle: 0.5,
          pieces: [
            { id: "table", model: tableRef, relation: { type: "at", at: { x: 0, z: 0 } } },
            { id: "lamp", model: lampRef, relation: { type: "on", piece: "table", site: "top" } },
          ],
        }],
      },
      { table: recessedTable, lamp },
    );
    assert.deepEqual(sameHost.faults.map((f) => f.message), []);
  });

  test("indexes row members, sites and unchanged row ordinals once instead of rescanning per ordinal (MX88/MX89)", (): void => {
    const tableRef = { type: "reference", target: "model", id: "table" } as const;
    const lampRef = { type: "reference", target: "model", id: "lamp" } as const;
    const chairRef = { type: "reference", target: "model", id: "chair" } as const;

    let siteIdReads: number = 0;
    const affordances: IAutoMovieModelPlace[] = Array.from({ length: 8 }, (_, i) => {
      const name: string = i === 7 ? "top" : `unused-${i}`;
      const base = topSite(name, 1, 1, 1);
      return {
        ...base,
        get id(): string { ++siteIdReads; return name; },
      } as unknown as IAutoMovieModelPlace;
    });
    const table = boxModel("table", [1, 1, 1], { affordances });
    const lamp = boxModel("lamp", [0.3, 0.3, 0.3]);
    const chair = boxModel("chair", [0.5, 0.8, 0.5]);

    let relationReads: number = 0;
    const trackedPiece = (
      id: string,
      model: typeof tableRef | typeof lampRef | typeof chairRef,
      rel: IAutoMovieEnvironmentPiece["relation"],
    ): IAutoMovieEnvironmentPiece => ({
      id,
      model,
      get relation() { ++relationReads; return rel; },
    });

    const runRow = (count: number, overrides?: IAutoMovieEnvironmentFurnishing["overrides"]) => {
      siteIdReads = 0;
      relationReads = 0;
      const result = runFurnishing(
        {
          type: "furnishing",
          room: { type: "size", width: 20, depth: 20 },
          rows: [{
            id: "set",
            count,
            aisle: 0.5,
            lead: "table",
            pieces: [
              trackedPiece("table", tableRef, { type: "at", at: { x: 0, z: 0 } }),
              trackedPiece("lamp", lampRef, { type: "on", piece: "table", site: "top" }),
              trackedPiece("chair", chairRef, { type: "beside", piece: "table", side: "front", faces: "toward", gap: 0.2 }),
            ],
          }],
          ...(overrides ? { overrides } : {}),
        },
        { table, lamp, chair },
      );
      return { ...result, siteIdReads, relationReads };
    };

    const two = runRow(2);
    assert.deepEqual(two.faults.map((f) => f.message), []);
    assert.equal(two.state.layout.placements.length, 6);
    // Affordances are indexed once for layout sites and once for furnishing support lookup (2 * 8 = 16), never rescanned per ordinal.
    assert.equal(two.siteIdReads, 16);
    // Unchanged row ordinals reuse the sample relation graph instead of re-standing every piece per ordinal.
    const six = runRow(6);
    assert.deepEqual(six.faults.map((f) => f.message), []);
    assert.equal(six.state.layout.placements.length, 18);
    assert.equal(six.siteIdReads, 16);
    assert.equal(six.relationReads, two.relationReads);

    // Override on one ordinal re-resolves only the overridden ordinal's dependency closure, preserves ordering, and reports invalid override.
    const overridden = runRow(4, {
      "set-2": { type: "at", at: { x: 8, z: 8 } },
      "ghost": { type: "at", at: { x: 0, z: 0 } },
    });
    assert.deepEqual(overridden.faults.map((f) => f.segments.slice(3)), [["overrides", "ghost"]]);
    assert.equal(overridden.siteIdReads, 16);
    assert.deepEqual(
      overridden.state.layout.placements.map((p) => p.id),
      [
        "yard/room/set-1", "yard/room/set-1/lamp", "yard/room/set-1/chair",
        "yard/room/set-2", "yard/room/set-2/lamp", "yard/room/set-2/chair",
        "yard/room/set-3", "yard/room/set-3/lamp", "yard/room/set-3/chair",
        "yard/room/set-4", "yard/room/set-4/lamp", "yard/room/set-4/chair",
      ],
    );
    const detachedTable = overridden.state.layout.placements.find((p) => p.id === "yard/room/set-2")!;
    const detachedLamp = overridden.state.layout.placements.find((p) => p.id === "yard/room/set-2/lamp")!;
    assert.deepEqual(detachedTable.frame.position, { x: 8, y: 0, z: 8 });
    assert.deepEqual(detachedLamp.frame.position, { x: 8, y: 1, z: 8 });

    // Positive controls: absent site and intra-group collision are still detected.
    const badSite = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        rows: [{
          id: "set",
          count: 2,
          aisle: 0.5,
          pieces: [
            { id: "table", model: tableRef, relation: { type: "at", at: { x: 0, z: 0 } } },
            { id: "lamp", model: lampRef, relation: { type: "on", piece: "table", site: "missing" } },
          ],
        }],
      },
      { table, lamp },
    );
    assert.ok(badSite.faults.some((f) => /Name a site with an area on table/.test(f.message)));

    const intraGroup = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        rows: [{
          id: "pair",
          count: 2,
          aisle: 0.5,
          pieces: [
            { id: "a", model: tableRef, relation: { type: "at", at: { x: 0, z: 0 } } },
            { id: "b", model: tableRef, relation: { type: "at", at: { x: 0.25, z: 0 } } },
          ],
        }],
      },
      { table },
    );
    assert.ok(intraGroup.faults.some((f) => /pair-1\/b overlaps pair-1\/a/.test(f.message)));
    assert.ok(intraGroup.faults.some((f) => /pair-2\/b overlaps pair-2\/a/.test(f.message)));
  });

  test("computes rotated asymmetric clearances and wall reservations without empty-clearance drift (MX90)", (): void => {
    const deskRef = { type: "reference", target: "model", id: "desk" } as const;
    const desk = boxModel("desk", [2, 0.8, 1]);

    // Rotated sample with asymmetric clearances in a row.
    const asymmetric = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 20, depth: 20 },
        rows: [{
          id: "r",
          count: 2,
          aisle: 1,
          pieces: [{
            id: "desk",
            model: deskRef,
            relation: { type: "at", at: { x: 0, z: 0 }, heading: 90 },
            clear: [
              { name: "front", side: "front", depth: 1.5, width: 2 },
              { name: "left", side: "left", depth: 0.5, width: 1 },
            ],
          }],
        }],
      },
      { desk },
    );
    assert.deepEqual(asymmetric.faults.map((f) => f.message), []);
    const [p1, p2] = asymmetric.state.layout.placements;
    // At heading 90 deg: desk spans x in [-0.5, 0.5], z in [-1, 1].
    // Front (+Z local -> +X world) clearance reaches x in [0.5, 2.0]; left (+X local -> -Z world) reaches z in [-1.5, -1.0].
    // Full width = 2.0 - (-0.5) = 2.5, so pitch dx = 2.5 + 1 = 3.5.
    assert.ok(Math.abs((p2!.frame.position.x - p1!.frame.position.x) - 3.5) < 1e-12);

    // Control: wall placement with withClear and empty clearances vs non-empty clearance.
    const bareWall = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        pieces: [{
          id: "desk",
          model: deskRef,
          relation: { type: "wall", wall: "-z", along: { align: "start" }, withClear: true },
          clear: [],
        }],
      },
      { desk },
    );
    assert.deepEqual(bareWall.faults.map((f) => f.message), []);
    // Against -z wall (z = -5, facing +z, local +x goes toward +x, span 10 from x=-5 to x=5):
    // fromStart 0 places left edge at x=-5, so desk center is at x = -4.
    assert.ok(Math.abs(bareWall.state.layout.placements[0]!.frame.position.x - (-4)) < 1e-12);

    const clearWall = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        pieces: [{
          id: "desk",
          model: deskRef,
          relation: { type: "wall", wall: "-z", along: { align: "start" }, withClear: true },
          clear: [{ name: "right", side: "right", depth: 1, width: 1 }],
        }],
      },
      { desk },
    );
    assert.deepEqual(clearWall.faults.map((f) => f.message), []);
    // Right side of desk is at x = -1 with depth 1 -> reaches x = -2, so lo = -2, hi = 1, width = 3 -> center at x = -3.
    assert.ok(Math.abs(clearWall.state.layout.placements[0]!.frame.position.x - (-3)) < 1e-12);
  });

  test("stands pieces along an outline", (): void => {
    const cylinderModel = (id: string, radius: number, height: number): IEnvironmentInput.IModel => {
      const parts = [{
        id: "top",
        name: null,
        material: null,
        attachedBone: null,
        geometry: { type: "primitive", shape: { type: "cylinder", radius, height } },
        transform: { translation: { x: 0, y: height / 2, z: 0 }, rotation: IDENTITY, scale: SCALE },
      }];
      return {
        publication: { key: id, model: { id, name: id, surfaces: {}, material: "wood", affordances: [] } },
        scene: { id, name: null, parts, materials: [], affordances: [] },
        fixed: [],
        joints: [],
        laws: [],
        solids: {},
      } as unknown as IEnvironmentInput.IModel;
    };

    const stool = boxModel("stool", [0.1, 0.45, 0.1]);
    const stoolRef = { type: "reference", target: "model", id: "stool" } as const;
    const tableRef = { type: "reference", target: "model", id: "table" } as const;

    // 1. Seven stools at 0.1 m gap around a round table of radius 0.6 m -> stand at 0.7 m;
    // enlarging the table to radius 0.9 m moves all seven stools to 1.0 m without another edit.
    const keys7 = ["s1", "s2", "s3", "s4", "s5", "s6", "s7"] as const;
    for (const [radius, expectedDist] of [[0.6, 0.7], [0.9, 1.0]] as const) {
      const roundTable = cylinderModel("table", radius, 0.75);
      const res = runFurnishing(
        {
          type: "furnishing",
          room: { type: "size", width: 10, depth: 10 },
          pieces: [
            { id: "table", model: tableRef, relation: { type: "at", at: { x: 0, z: 0 } } },
            {
              id: "stools",
              model: stoolRef,
              relation: { type: "outline", of: "table", keys: keys7, gap: 0.1, facing: "toward" },
            },
          ],
        },
        { table: roundTable, stool },
      );
      assert.deepEqual(res.faults.map((f) => f.message), []);
      const placedStools = res.state.layout.placements.filter((p) => p.path[1] === "stools");
      assert.equal(placedStools.length, 7);
      for (const p of placedStools) {
        const dist: number = hypotBinary64(p.frame.position.x, p.frame.position.z);
        assert.ok(Math.abs(dist - expectedDist) <= 1e-9, `Expected radius ${expectedDist}, got ${dist}`);
        // Facing toward center: local +Z points inward toward (0, 0).
        const fwd = rotateVector(p.frame.rotation, { x: 0, y: 0, z: 1 });
        const inwardDot: number = (fwd.x * -p.frame.position.x + fwd.z * -p.frame.position.z) / dist;
        assert.ok(inwardDot > 1 - 1e-9, `Expected stool facing toward center, dot=${inwardDot}`);
      }
    }

    // 2. Guards facing "away" around a monument point outward.
    const monument = boxModel("monument", [1.0, 2.0, 1.0]);
    const guard = boxModel("guard", [0.1, 1.7, 0.1]);
    const monumentRef = { type: "reference", target: "model", id: "monument" } as const;
    const guardRef = { type: "reference", target: "model", id: "guard" } as const;
    const guards = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        pieces: [
          { id: "monument", model: monumentRef, relation: { type: "at", at: { x: 0, z: 0 } } },
          {
            id: "guards",
            model: guardRef,
            relation: { type: "outline", of: "monument", keys: ["g1", "g2", "g3", "g4"], gap: 0.2, facing: "away" },
          },
        ],
      },
      { monument, guard },
    );
    assert.deepEqual(guards.faults.map((f) => f.message), []);
    for (const p of guards.state.layout.placements.filter((row) => row.path[1] === "guards")) {
      const fwd = rotateVector(p.frame.rotation, { x: 0, y: 0, z: 1 });
      const outwardDot: number = fwd.x * p.frame.position.x + fwd.z * p.frame.position.z;
      assert.ok(outwardDot > 0, "Guard facing away must face outward");
    }

    // 3. Oblong table 2.4 m x 1.0 m at gap 0.1 m -> exact offset outline length 2(2.4 + 1.0) + 2*pi*0.1 = 7.4283 m.
    const oblong = boxModel("oblong", [2.4, 0.75, 1.0]);
    const oblongCurve = outlineStations.fromHosts(
      [{ id: "oblong", model: oblong, pose: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY } }],
      0.1,
    );
    assert.ok(Math.abs(oblongCurve.length - (2 * (2.4 + 1.0) + 2 * Math.PI * 0.1)) <= 1e-9);
    assert.equal(Number(oblongCurve.length.toFixed(4)), 7.4283);

    // 4. Two touching square tables of 0.8 m at gap 0.1 m -> common outline length 2(1.6 + 0.8) + 2*pi*0.1 = 5.4283 m;
    // seven people stand round both and nobody sits between them.
    const sq = boxModel("sq", [0.8, 0.75, 0.8]);
    const sqRef = { type: "reference", target: "model", id: "sq" } as const;
    const joinedCurve = outlineStations.fromHosts(
      [
        { id: "t1", model: sq, pose: { position: { x: -0.4, y: 0, z: 0 }, rotation: IDENTITY } },
        { id: "t2", model: sq, pose: { position: { x: 0.4, y: 0, z: 0 }, rotation: IDENTITY } },
      ],
      0.1,
    );
    assert.ok(Math.abs(joinedCurve.length - (2 * (1.6 + 0.8) + 2 * Math.PI * 0.1)) <= 1e-9);
    assert.equal(Number(joinedCurve.length.toFixed(4)), 5.4283);

    const joined = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        pieces: [
          { id: "t1", model: sqRef, relation: { type: "at", at: { x: -0.4, z: 0 } } },
          { id: "t2", model: sqRef, relation: { type: "at", at: { x: 0.4, z: 0 } } },
          {
            id: "seats",
            model: stoolRef,
            relation: { type: "outline", of: ["t1", "t2"], keys: keys7, gap: 0.1, facing: "toward" },
          },
        ],
      },
      { sq, stool },
    );
    assert.deepEqual(joined.faults.map((f) => f.message), []);
    const joinedSeats = joined.state.layout.placements.filter((p) => p.path[1] === "seats");
    assert.equal(joinedSeats.length, 7);
    // Every seat stands outside the combined 1.6 x 0.8 footprint (never between the two touching tables at x = 0, |z| <= 0.4).
    for (const p of joinedSeats) {
      const insideUnion: boolean =
        Math.abs(p.frame.position.x) < 0.8 && Math.abs(p.frame.position.z) < 0.4;
      assert.equal(insideUnion, false, `Seat stood inside the joined tables at (${p.frame.position.x}, ${p.frame.position.z})`);
    }

    // 5. Chair with front edge 0.2 m ahead of its origin (depth 0.4 m centered at origin) at gap 0.1 m ->
    // reports solid overlap of 0.1 m beside gap 0.1 m.
    const chair = boxModel("chair", [0.4, 0.8, 0.4]);
    const chairRef = { type: "reference", target: "model", id: "chair" } as const;
    const overlapping = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        pieces: [
          { id: "table", model: { type: "reference", target: "model", id: "oblong" }, relation: { type: "at", at: { x: 0, z: 0 } } },
          {
            id: "chairs",
            model: chairRef,
            relation: { type: "outline", of: "table", keys: ["c1", "c2"], gap: 0.1, facing: "toward" },
          },
        ],
      },
      { oblong, chair },
    );
    assert.ok(
      overlapping.faults.some((f) => /outline gap 0\.1 m/.test(f.message) && /0\.1000 m/.test(f.message)),
      `Expected 0.1 m overlap at 0.1 m gap, got: ${JSON.stringify(overlapping.faults.map((f) => f.message))}`,
    );

    // 6. Stated spacing that fits only 5 of 7 keys places those 5 and reports the unfitted keys.
    const partial = runFurnishing(
      {
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        pieces: [
          { id: "t1", model: sqRef, relation: { type: "at", at: { x: -0.4, z: 0 } } },
          { id: "t2", model: sqRef, relation: { type: "at", at: { x: 0.4, z: 0 } } },
          {
            id: "seats",
            model: stoolRef,
            relation: { type: "outline", of: ["t1", "t2"], keys: keys7, gap: 0.1, facing: "toward", spacing: 1.0 },
          },
        ],
      },
      { sq, stool },
    );
    assert.equal(partial.state.layout.placements.filter((p) => p.path[1] === "seats").length, 5);
    assert.ok(partial.faults.some((f) => f.message.includes("s6") && f.message.includes("s7")));

    // 7. Work proof: host compiled outline is read once at N=7 and once at 2N=14 keys.
    for (const keyCount of [7, 14]) {
      let partReads: number = 0;
      const baseOblong = boxModel("oblong", [2.4, 0.75, 1.0]);
      const rawParts = baseOblong.scene.parts;
      const watchedOblong = {
        ...baseOblong,
        scene: Object.defineProperty({ ...baseOblong.scene }, "parts", {
          enumerable: true,
          get: () => {
            ++partReads;
            return rawParts;
          },
        }),
      } as unknown as IEnvironmentInput.IModel;
      const keys = Array.from({ length: keyCount }, (_, i) => `k${i + 1}`) as [string, ...string[]];
      const curve = outlineStations.fromHosts(
        [{ id: "oblong", model: watchedOblong, pose: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY } }],
        0.1,
      );
      const placedKeys = outlineStations.placeKeys({ curve, keys, facing: "toward" });
      assert.equal(placedKeys.stations.length, keyCount);
      // 1 read in tryExactCircle + 1 read in hostPlanRegions = constant 2 reads independent of N and 2N!
      assert.equal(partReads, 2);
    }
  });
});
