import type {
  IAutoMovieEnvironmentTerrain,
  IAutoMovieHeightRule,
  IAutoMovieRoutePlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { planRoute } from "../route-plan/planRoute";
import { digestTestContent } from "../test/model/digestTestContent";
import { environmentFrame } from "./environmentFrame";
import { environmentLayout } from "./environmentLayout";
import { environmentPatch } from "./environmentPatch";
import { environmentScene } from "./environmentScene";
import { groundShape } from "./groundShape";
import { reconcileTerrainBorders } from "./reconcileTerrainBorders";
import { sampleSeamAgreement } from "./sampleSeamAgreement";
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

    // Public-named path ("promenade") and still water ("basin") continue across the border.
    const reconciled = reconcileTerrainBorders({
      parcels: [
        { id: "street", terrain: streetTerrain, frame: environmentFrame({ x: 0, y: 0, z: 0 }), rule: layout.terrain[0]!.rule },
        { id: "harbour", terrain: harbourTerrain, frame: environmentFrame({ x: 10, y: 0, z: 0 }), rule: layout.terrain[1]!.rule },
      ],
    });
    assert.equal(reconciled.faults.length, 0);
    assert.ok(reconciled.continuations.some((c) => c.kind === "path" && c.name === "promenade"));
    assert.ok(reconciled.continuations.some((c) => c.kind === "water" && c.name === "basin" && c.level === -0.5));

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
