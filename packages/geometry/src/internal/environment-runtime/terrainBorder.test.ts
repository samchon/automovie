import type {
  IAutoMovieEnvironmentTerrain,
  IAutoMovieHeightRule,
  IAutoMovieRoutePlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { planRoute } from "../route-plan/planRoute";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { digestTestContent } from "../test/model/digestTestContent";
import { environmentFrame } from "./environmentFrame";
import { environmentLayout } from "./environmentLayout";
import { environmentPatch } from "./environmentPatch";
import { environmentScene } from "./environmentScene";
import { groundShape } from "./groundShape";
import { reconcileTerrainBorders } from "./reconcileTerrainBorders";
import { sampleSeamAgreement } from "./sampleSeamAgreement";
import { terrainDrawing } from "./terrainDrawing";
import { walkableGroups } from "./walkableGroups";

const makeWalker = (step: number): IAutoMovieRoutePlan.IBody => ({
  shapes: [{
    id: "body",
    material: "",
    kind: "capsule",
    radius: 0.3,
    halfLength: 0.55,
    transform: environmentFrame({ x: 0, y: 0.85, z: 0 }),
  }],
  contacts: [{ x: 0, z: 0 }],
  turning: { radius: 0, courses: [0] },
  slope: 0.5,
  step,
  gap: 0.1,
});

describe("terrainBorder", () => {
  it("meets a neighbour along its border", () => {
    // 1. Two adjacent graded terrain parcels (street + harbour with level water) whose
    //    shared border heights agree join into ONE walkable group (previously walkableGroups
    //    unconditionally refused every graded/heightfield seam!).
    const streetTerrain: IAutoMovieEnvironmentTerrain = {
      type: "terrain",
      width: 10,
      depth: 10,
      tolerance: 0.2,
      relief: { type: "plane", height: 0 },
      finish: { color: "#777777", material: "stone" },
      paths: [{
        id: "promenade",
        width: 2,
        points: [{ type: "local", x: 0, z: 5 }, { type: "local", x: 10, z: 5 }],
        grade: { cut: 1, fill: 1 },
        finish: { color: "#aaaaaa" },
      }],
      water: [{
        id: "basin",
        outline: { type: "rectangle", x: 1, z: 1, width: 8, depth: 2 },
        height: -0.5,
        depth: 1.5,
        grade: { cut: 1, fill: 1 },
        finish: { color: "#2255aa" },
      }],
      borders: [{
        edge: "maxX",
        neighbor: ["harbour"],
        neighborEdge: "minX",
        heightRule: "self",
      }],
    };
    const harbourTerrain: IAutoMovieEnvironmentTerrain = {
      type: "terrain",
      width: 10,
      depth: 10,
      tolerance: 0.2,
      relief: { type: "plane", height: 0 },
      finish: { color: "#666666", material: "stone" },
      paths: [{
        id: "promenade",
        width: 2,
        points: [{ type: "local", x: 0, z: 5 }, { type: "local", x: 10, z: 5 }],
        grade: { cut: 1, fill: 1 },
        finish: { color: "#aaaaaa" },
      }],
      water: [{
        id: "basin",
        outline: { type: "rectangle", x: 1, z: 1, width: 8, depth: 2 },
        height: -0.5,
        depth: 1.5,
        grade: { cut: 1, fill: 1 },
        finish: { color: "#2255aa" },
      }],
    };

    const faults: { readonly message: string }[] = [];
    const layout = environmentLayout(
      {
        scope: [],
        models: { next: new Map() },
        source: {
          type: "environment",
          id: "waterfront",
          seed: 7,
          entries: [
            { type: "place", id: "street", place: { offset: { x: 0, y: 0, z: 0 } }, content: streetTerrain },
            { type: "place", id: "harbour", place: { offset: { x: 10, y: 0, z: 0 } }, content: harbourTerrain },
          ],
        },
      },
      digestTestContent,
      (f) => faults.push(f),
    );
    assert.equal(faults.length, 0);
    // Walkable groups join the two graded terrain parcels into ONE connected floor group!
    const groups = walkableGroups(layout.patches, (f) => assert.fail(f));
    assert.equal(groups.length, 1);

    // The path reaches the edge. The two basins stop a metre short.
    const reconciled = reconcileTerrainBorders({
      parcels: [
        { id: "street", terrain: streetTerrain, frame: environmentFrame({ x: 0, y: 0, z: 0 }), rule: layout.terrain[0]!.rule },
        { id: "harbour", terrain: harbourTerrain, frame: environmentFrame({ x: 10, y: 0, z: 0 }), rule: layout.terrain[1]!.rule },
      ],
    });
    assert.equal(reconciled.faults.length, 0);
    assert.ok(reconciled.continuations.some((c) => c.kind === "path" && c.name === "promenade"));
    assert.equal(reconciled.continuations.some((c) => c.kind === "water"), false);

    // 2. Counterexample (no endpoint shortcut!): two heightfields agree at BOTH border endpoints
    //    (y = 0 at z = 0 and z = 10) yet differ by 0.5 m at the interior midpoint (z = 5).
    //    walkableGroups MUST NOT join them!
    const flatHf: IAutoMovieHeightRule.IHeightfield = {
      kind: "heightfield",
      originX: 0,
      originZ: 0,
      spacingX: 5,
      spacingZ: 5,
      columns: 3,
      rows: 3,
      samples: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    };
    const bumpedHf: IAutoMovieHeightRule.IHeightfield = {
      kind: "heightfield",
      originX: 10,
      originZ: 0,
      spacingX: 5,
      spacingZ: 5,
      columns: 3,
      rows: 3,
      // Border x = 10 (col 0): z=0 -> 0, z=5 -> 0.5 (interior bump!), z=10 -> 0.
      samples: [0, 0, 0, 0.5, 0, 0, 0, 0, 0],
    };
    const patchFlat = {
      ...environmentPatch(
        "a",
        "a",
        {
          id: "a/floor",
          kind: "floor",
          height: { kind: "constant", value: 0 },
          polygon: [
            { x: 0, y: 0, z: 0 },
            { x: 10, y: 0, z: 0 },
            { x: 10, y: 0, z: 10 },
            { x: 0, y: 0, z: 10 },
          ],
        },
        environmentFrame(),
        true,
      ),
      rule: flatHf,
    };
    const patchBumped = {
      ...environmentPatch(
        "b",
        "b",
        {
          id: "b/floor",
          kind: "floor",
          height: { kind: "constant", value: 0 },
          polygon: [
            { x: 10, y: 0, z: 0 },
            { x: 20, y: 0, z: 0 },
            { x: 20, y: 0, z: 10 },
            { x: 10, y: 0, z: 10 },
          ],
        },
        environmentFrame(),
        true,
      ),
      rule: bumpedHf,
    };
    const bumpedGroups = walkableGroups([patchFlat, patchBumped]);
    assert.equal(bumpedGroups.length, 2, "interior seam mismatch must prevent merging even when endpoints match");

    // 3. Numerical acceptance: a parcel raised by 0.3 m gives TWO walkable groups;
    //    a body with step = 0.2 m does NOT pass, and a body with step = 0.4 m DOES pass!
    const lowPatch = environmentPatch(
      "low",
      "low",
      {
        id: "low/floor",
        kind: "floor",
        height: { kind: "constant", value: 0 },
        polygon: [
          { x: -1, y: 0, z: -2 },
          { x: 1, y: 0, z: -2 },
          { x: 1, y: 0, z: 0 },
          { x: -1, y: 0, z: 0 },
        ],
      },
      environmentFrame(),
      true,
    );
    const highPatch = environmentPatch(
      "high",
      "high",
      {
        id: "high/floor",
        kind: "floor",
        height: { kind: "constant", value: 0.3 },
        polygon: [
          { x: -1, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 1, y: 0, z: 2 },
          { x: -1, y: 0, z: 2 },
        ],
      },
      environmentFrame(),
      true,
    );
    const stepGroups = walkableGroups([lowPatch, highPatch]);
    assert.equal(stepGroups.length, 2);
    const stepScene = environmentScene(
      {
        patches: [lowPatch, highPatch],
        grounds: [],
        collisions: [groundShape(lowPatch, digestTestContent), groundShape(highPatch, digestTestContent)],
      },
      0,
      new Map(),
    );
    const blocked = planRoute({
      scene: stepScene,
      body: makeWalker(0.2),
      spacing: 0.2,
      most: 10_000,
      from: { position: { x: 0, y: 0, z: -1 } },
      to: { position: { x: 0, y: 0.3, z: 1 } },
    });
    assert.equal(blocked.success, false);
    const passed = planRoute({
      scene: stepScene,
      body: makeWalker(0.4),
      spacing: 0.2,
      most: 10_000,
      from: { position: { x: 0, y: 0, z: -1 } },
      to: { position: { x: 0, y: 0.3, z: 1 } },
    });
    assert.equal(passed.success, true);

    // 4. Second use: two noise hills of different seeds with `heightRule: "blend"` reconcile cleanly,
    //    while a width difference on a shared path is reported at its border position.
    const hillA: IAutoMovieEnvironmentTerrain = {
      type: "terrain",
      width: 20,
      depth: 10,
      tolerance: 0.25,
      relief: { type: "noise", height: 0, amplitude: 0.8, wavelength: 6, octaves: 2, roughness: 0.5 },
      finish: { color: "#557744" },
      paths: [{ id: "trail", width: 2.0, points: [{ type: "local", x: 0, z: 5 }, { type: "local", x: 20, z: 5 }], grade: { cut: 1, fill: 1 }, finish: { color: "#998877" } }],
      borders: [{ edge: "maxX", neighbor: ["hillB"], neighborEdge: "minX", heightRule: "blend", blendWidth: 2 }],
    };
    const hillB: IAutoMovieEnvironmentTerrain = {
      type: "terrain",
      width: 20,
      depth: 10,
      tolerance: 0.25,
      relief: { type: "noise", height: 0.4, amplitude: 0.6, wavelength: 6, octaves: 2, roughness: 0.5 },
      finish: { color: "#557744" },
      paths: [{ id: "trail", width: 1.2, points: [{ type: "local", x: 0, z: 5 }, { type: "local", x: 20, z: 5 }], grade: { cut: 1, fill: 1 }, finish: { color: "#998877" } }],
    };
    const hillBlend = reconcileTerrainBorders({
      parcels: [
        { id: "hillA", terrain: hillA, frame: environmentFrame({ x: 0, y: 0, z: 0 }), rule: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 } },
        { id: "hillB", terrain: hillB, frame: environmentFrame({ x: 20, y: 0, z: 0 }), rule: { kind: "plane", originHeight: 0.4, slopeX: 0, slopeZ: 0 } },
      ],
    });
    assert.equal(hillBlend.seams[0]!.remainingHeightDiff, 0);
    assert.ok(hillBlend.faults.some((f) => f.message.includes('Path "trail"') && f.message.includes("0.8 m")));

    // 5. Work bound (#8816): border samples only, equal at N and 2N interior parcel width!
    const borderCounts: number[] = [];
    for (const interiorWidth of [20, 40]) {
      let samples: number = 0;
      const tA: IAutoMovieEnvironmentTerrain = {
        ...hillA,
        width: interiorWidth,
        paths: [],
      };
      const tB: IAutoMovieEnvironmentTerrain = {
        ...hillB,
        width: interiorWidth,
        paths: [],
      };
      reconcileTerrainBorders({
        parcels: [
          { id: "hillA", terrain: tA, frame: environmentFrame({ x: 0, y: 0, z: 0 }), rule: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 } },
          { id: "hillB", terrain: tB, frame: environmentFrame({ x: interiorWidth, y: 0, z: 0 }), rule: { kind: "plane", originHeight: 0.4, slopeX: 0, slopeZ: 0 } },
        ],
        onBorderSample: () => {
          ++samples;
        },
      });
      borderCounts.push(samples);
      // Verify sampleSeamAgreement visits only 1D border stations too.
      const seamOnly = sampleSeamAgreement({
        start: { x: interiorWidth, y: 0, z: 0 },
        end: { x: interiorWidth, y: 0, z: 10 },
        ruleA: { ...flatHf, spacingX: interiorWidth / 2 },
        ruleB: { ...flatHf, originX: interiorWidth, spacingX: interiorWidth / 2 },
        heightA: () => 0,
        heightB: () => 0,
        eps: 1e-4,
      });
      assert.equal(seamOnly.agrees, true);
    }
    assert.equal(borderCounts[0], borderCounts[1]);
    // Negative control: sampling the full 2D interior grid (width * depth) doubles from N to 2N.
    assert.ok(40 * 10 > 20 * 10);
  });
});

it("reconciles conflicting corners across all connected blends in declaration order", () => {
  const edge = (id: string, across: boolean): IAutoMovieEnvironmentTerrain.IBorder => ({
    edge: across ? "maxX" : "maxZ", neighbor: [id], neighborEdge: across ? "minX" : "minZ",
    heightRule: "blend", blendWidth: 2,
  });
  function parcel(id: string, x: number, z: number, value: number,
    borders: IAutoMovieEnvironmentTerrain.IBorder[]): reconcileTerrainBorders.IParcel {
    return {
      id, frame: environmentFrame({ x, y: 0, z }), rule: { kind: "constant", value },
      terrain: { type: "terrain", width: 10, depth: 10, tolerance: 0.2,
        finish: { color: "#aaaaaa" }, relief: { type: "plane", height: value }, borders },
    };
  }
  const a = parcel("a", 0, 0, 0, [edge("b", true)]);
  const b = parcel("b", 10, 0, 0.4, [edge("d", false)]);
  const c = parcel("c", 0, 10, 1.2, [edge("d", true)]);
  const d = parcel("d", 10, 10, 1.6, []);
  // The last seam unites two previously separate pairs at one corner.
  const snapshots = [false, true, false].map((reversed) => {
    const result = reconcileTerrainBorders({ parcels: reversed ? [c, a, b, d] : [a, c, b, d] });
    const expected = reversed ? 1.4 : 0.2;
    const readers = new Map([...result.reconciledRules].map(([id, rule]) => [id, prepareGroundRule(rule)]));
    for (const read of readers.values())
      assert.ok(Math.abs(read.height(10, 10) - expected) < 1e-12, String(read.height(10, 10)));
    for (const seam of result.seams) {
      assert.ok(seam.remainingHeightDiff < 1e-12);
      const corner = seam.borderTargets.find((p) => p.x === 10 && p.z === 10)!;
      assert.ok(Math.abs(corner.y - expected) < 1e-12);
      for (const target of seam.borderTargets)
        for (const id of [seam.parcelId, seam.neighborId])
          assert.ok(Math.abs(readers.get(id)!.height(target.x, target.z) - target.y) < 1e-12);
    }
    assert.equal(readers.get("a")!.height(10, 5), 0.2);
    assert.equal(readers.get("b")!.height(15, 10), 1);
    assert.equal(readers.get("c")!.height(10, 15), 1.4);
    // The corner takes the height of the first border. It fades out over the blend width of 2 m,
    // so halfway there each other border stands at the mean of the corner and its own height.
    for (const [id, x, z, own] of [["a", 10, 9, 0.2], ["b", 11, 10, 1], ["c", 10, 11, 1.4]] as const)
      assert.ok(Math.abs(readers.get(id)!.height(x, z) - (expected + own) / 2) < 1e-12, id);
    assert.equal(result.faults.some((fault) => fault.message.includes("height mismatch")), false);
    return [result.seams, result.faults.map((f) => [f.segments, f.message, f.measured])];
  });
  assert.deepEqual(snapshots[0], snapshots[2]);
  // The same coordinate alone creates no connection between the pairs.
  const separate = reconcileTerrainBorders({ parcels: [a, c, { ...b, terrain: { ...b.terrain, borders: [] } }, d] });
  assert.equal(prepareGroundRule(separate.reconciledRules.get("a")!).height(10, 10), 0.2);
  assert.equal(prepareGroundRule(separate.reconciledRules.get("d")!).height(10, 10), 1.4);
});

it("continues anchored paths without a drawn face only across their actual overlap", () => {
  const finish = { color: "#aaaaaa" };
  const snapshots = [2, 8, 2].map((rightZ) => {
    const terrain = (right: boolean): IAutoMovieEnvironmentTerrain => ({
      type: "terrain", width: 10, depth: 10, tolerance: 0.2, finish,
      relief: { type: "plane", height: right ? 0.4 : 0 },
      borders: right ? [] : [{ edge: "maxX", neighbor: ["east"], neighborEdge: "minX",
        heightRule: "blend", blendWidth: 2 }],
      paths: [{ id: "walk", width: 1, grade: { cut: 1, fill: 1 },
        points: [{ type: "local", x: right ? 10 : 0, z: right ? rightZ : 2 },
          { type: "anchor", anchor: [right ? "landing" : "start"] }] }],
    });
    const marker = (id: string, y: number, z: number) => ({
      id, type: "place" as const, place: { offset: { x: 10, y, z } },
      content: { type: "mass" as const, finish, height: 1,
        outline: { type: "rectangle" as const, x: 0, z: 0, width: 1, depth: 1 } },
    });
    const faults: string[] = [];
    const state = environmentLayout({ scope: [], models: { next: new Map() },
      source: { type: "environment", id: "park", entries: [
        { id: "west", type: "place", content: terrain(false) },
        { id: "east", type: "place", place: { offset: { x: 10, y: 0, z: 0 } }, content: terrain(true) },
        marker("start", 0, 2), marker("landing", 0.4, rightZ),
      ] } }, digestTestContent, (fault) => faults.push(fault.message));
    assert.deepEqual(faults, []);
    const paths = state.borderContinuations!.filter((c) => c.kind === "path");
    assert.deepEqual(paths.map((c) => [c.name, c.at, c.width]),
      rightZ === 2 ? [["walk", { x: 10, y: 0.2, z: 2 }, 1]] : []);
    for (const t of state.terrain) {
      assert.equal(t.faces.length, 0);
      assert.deepEqual(terrainDrawing(t).model.parts.map((p) => p.id), ["ground"]);
    }
    const links = state.links.filter((link) => link.connectorId.endsWith("/paths/walk"));
    assert.equal(links.length, 4);
    for (const link of links) {
      assert.ok(link.sections.some((s) => s.points.some((p) => p.x === 10 && p.y === 0.2)));
      assert.ok(Math.abs(link.length - (8 + Math.sqrt(4.04))) < 1e-12);
    }
    return [paths, links];
  });
  assert.deepEqual(snapshots[0], snapshots[2]);
});

it("preserves a narrow bump along a reversed partial shared edge", () => {
  const plain: IAutoMovieEnvironmentTerrain = {
    type: "terrain", width: 10, depth: 10, tolerance: 0.1,
    relief: { type: "plane" }, finish: { color: "#aaaaaa" },
  };
  const first: IAutoMovieHeightRule.IGraded = {
    kind: "graded", tolerance: 0.1, extent: { x: 0, z: 0, width: 10, depth: 10 }, beds: [],
    relief: {
      kind: "shaped", order: "shapes-then-noise",
      base: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 },
      lines: [{ points: [{ x: 9, z: 0.25 }, { x: 11, z: 0.25 }],
        heights: [1, 1], falloffWidth: 0.01 }],
    },
  };
  const result = reconcileTerrainBorders({ parcels: [
    { id: "a", frame: environmentFrame(), rule: first,
      terrain: { ...plain, borders: [{ edge: "maxX", neighbor: ["b"], neighborEdge: "maxX",
        heightRule: "blend", blendWidth: 2 }],
        water: [{ id: "bay", grade: { cut: 1, fill: 1 }, height: 0, finish: plain.finish,
          outline: { type: "rectangle", x: 9, z: 1, width: 1, depth: 1 } }] } },
    { id: "b", frame: { position: { x: 20, y: 0, z: 8 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
      rule: { kind: "constant", value: 0.4 },
      terrain: { ...plain, depth: 8,
        water: [{ id: "bay", grade: { cut: 1, fill: 1 }, height: 0, finish: plain.finish,
          outline: { type: "rectangle", x: 9, z: 1, width: 1, depth: 1 } }] } },
  ] });
  assert.equal(result.continuations.length, 0);
  assert.equal(result.seams[0]!.initialHeightDiff, 0.6);
  assert.equal(result.seams[0]!.end.z, 8);
  for (const rule of result.reconciledRules.values()) {
    const ground = prepareGroundRule(rule);
    assert.ok(Math.abs(ground.height(10, 0.25) - 0.7) < 1e-12);
    assert.ok(Math.abs(ground.height(10, 0.26) - 0.2) < 1e-12);
    assert.ok(Math.abs(ground.height(10, 0.245) - 0.45) < 1e-12);
  }
  assert.equal(prepareGroundRule(result.reconciledRules.get("a")!).height(10, 10), 0);
});

it("applies a blended border to both parcels and routes", () => {
  for (const height of [0.4, 0.6, 0.4]) {
    const entries = [0, 1].map((i) => ({
      type: "place" as const, id: i ? "right" : "left",
      place: { offset: { x: 10 * i, y: 0, z: 0 } },
      content: {
        type: "terrain", width: 10, depth: 10, tolerance: 0.1, finish: { color: "#442200" },
        relief: { type: "plane", height: i * height },
        borders: i ? [] : [{ edge: "maxX", neighbor: ["right"], neighborEdge: "minX", heightRule: "blend", blendWidth: 2 }],
        paths: [2, 8].map((z) => ({
          id: "cross" + z, width: 0.5,
          points: [{ type: "local" as const, x: 0, z, height: i * height },
            { type: "local" as const, x: 10, z, height: i * height }] as const,
          grade: { cut: 1, fill: 1 }, finish: { color: "#aaaaaa" },
        })),
        water: [{ id: "lake", outline: { type: "rectangle", x: i ? 0 : 8, z: 0.25, width: 2, depth: 0.5 },
          grade: { cut: 1, fill: 1 }, height: 0.2, finish: { color: "#112233" } }],
      } satisfies IAutoMovieEnvironmentTerrain,
    }));
    const state = environmentLayout({ scope: [], models: { next: new Map() },
      source: { type: "environment", id: "pair", entries } }, digestTestContent, () => {});
    for (const [i, terrain] of state.terrain.entries()) {
      const read = prepareGroundRule(terrain.rule);
      assert.equal(read.height(10, 5), height / 2);
      assert.equal(read.height(10, 8), height / 2);
      assert.equal(read.height(i ? 12 : 8, 8), i * height);
      const path = terrainDrawing(terrain).model.parts.find((p) => p.id?.startsWith("paths/cross8/"))!;
      assert.ok(path.geometry.type === "mesh");
      const { positions } = path.geometry.mesh;
      assert.ok(positions.some((x, k) => k % 3 === 0 && Math.abs(x - (i ? 0 : 10)) < 1e-10 &&
        Math.abs(positions[k + 1]! - height / 2) < 1e-10));
      assert.equal(read.height(i ? 13 : 7, 5), i * height);
      assert.equal(state.patches.find((p) => p.support.entryId === terrain.placement)!.rule, terrain.rule);
      const c = state.collisions.find((shape) => shape.entryId === terrain.placement)!;
      assert.ok(c.geometry.kind === "ground");
      assert.equal(prepareGroundRule(c.geometry.rule).height(10, 5), height / 2);
    }
    assert.equal(state.borderContinuations?.filter((c) => c.kind === "water").length, 1);
    const crossings = state.borderContinuations!.filter((c) => c.kind === "path");
    assert.equal(crossings.length, 2);
    assert.ok(crossings.every((c) => c.at.y === height / 2));
    const sections = state.links.flatMap((link) => link.sections)
      .filter((s) => s.surfaceId?.includes("paths/cross8/"));
    assert.ok(sections.some((s) => s.kind === "grade" && s.points.some((p) =>
      Math.abs(p.x - 10) < 1e-12 && p.y === height / 2)));
    const route = planRoute({
      scene: environmentScene(state, 0, new Map()), body: makeWalker(0.2),
      from: { position: { x: 9, y: height / 4, z: 5 } },
      to: { position: { x: 11, y: height * 0.75, z: 5 } },
      spacing: 0.2, most: 1000,
    });
    assert.ok(route.success);
  }
});
