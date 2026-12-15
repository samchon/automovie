import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IHumanMasterLodFaceSpec } from "./IHumanMasterLodFaceSpec";
import { buildHumanMasterLodGrid } from "./buildHumanMasterLodGrid";

describe("buildHumanMasterLodGrid", (): void => {
  const syntheticSpec: IHumanMasterLodFaceSpec = {
    trunk: {
      stationChord: 0.004,
      minStationStep: 0.008,
      maxStationStep: 0.024,
      phases: 96,
      phaseWindows: [
        { start: 0, end: Math.PI / 3, weight: 2.5 },
        { start: 2 * Math.PI - Math.PI / 3, end: 2 * Math.PI, weight: 2.5 },
      ],
      windows: [
        {
          start: 0.7,
          end: 0.84,
          stationChord: 0.0005,
          minStationStep: 0.002,
          maxStationStep: 0.006,
        },
      ],
    },
    arm: { stationChord: 0.0025, minStationStep: 0.008, maxStationStep: 0.022, phases: 28 },
    hand: { stationChord: 0.0015, minStationStep: 0.004, maxStationStep: 0.012, phases: 28 },
    leg: { stationChord: 0.003, minStationStep: 0.01, maxStationStep: 0.026, phases: 32 },
    finger: { stationChord: 0.0006, minStationStep: 0.003, maxStationStep: 0.008, phases: 20 },
    toe: { stationChord: 0.0006, minStationStep: 0.003, maxStationStep: 0.008, phases: 16 },
    ear: { stationChord: 0.0008, minStationStep: 0.0015, maxStationStep: 0.005, phases: 40 },
    breast: { stationChord: 0.0015, minStationStep: 0.002, maxStationStep: 0.008, phases: 32 },
    nose: { stationChord: 0.0006, minStationStep: 0.001, maxStationStep: 0.0035, phases: 32 },
    nostril: { stationChord: 0.0005, minStationStep: 0.0008, maxStationStep: 0.0025, phases: 24 },
    mouthSac: { stationChord: 0.0006, minStationStep: 0.0015, maxStationStep: 0.005, phases: 48 },
    eyePocket: { stationChord: 0.0006, minStationStep: 0.0015, maxStationStep: 0.005, phases: 32 },
  };

  test("pairs every bilateral owner with an identical .mirror entry and satisfies grid invariants", (): void => {
    const fingers: readonly string[] = ["finger.a", "finger.b"];
    const toes: readonly string[] = ["toe.a", "toe.b"];
    const first: Map<string, IAutoMovieConstructionRealization.IFaceGrid> =
      buildHumanMasterLodGrid(syntheticSpec, fingers, toes);
    const second: Map<string, IAutoMovieConstructionRealization.IFaceGrid> =
      buildHumanMasterLodGrid(syntheticSpec, fingers, toes);

    assert.deepEqual([...first.entries()], [...second.entries()]);

    const bilateralOwners: readonly string[] = [
      "arm",
      "hand",
      "leg",
      "auricle",
      "breast",
      "nostril",
      "eye.pocket",
      ...fingers,
      ...toes,
    ];
    for (const owner of bilateralOwners) {
      assert.ok(first.has(owner), `missing ${owner}`);
      assert.ok(first.has(`${owner}.mirror`), `missing ${owner}.mirror`);
      assert.strictEqual(first.get(owner), first.get(`${owner}.mirror`));
    }
    assert.equal(first.has("ear"), false);
    assert.equal(first.has("ear.mirror"), false);
    for (const midline of ["trunk", "nose", "mouth.sac"]) {
      assert.ok(first.has(midline), `missing midline ${midline}`);
      assert.equal(first.has(`${midline}.mirror`), false);
    }

    for (const [name, grid] of first) {
      if (grid.phases !== undefined) {
        assert.ok(
          Number.isInteger(grid.phases) &&
            grid.phases >= 12 &&
            grid.phases % 4 === 0,
          `${name} phases ${grid.phases} must be a multiple of 4 >= 12`,
        );
      }
      if (grid.stationChord !== undefined)
        assert.ok(grid.stationChord > 0, `${name} stationChord must be positive`);
      if (
        grid.minStationStep !== undefined &&
        grid.maxStationStep !== undefined
      )
        assert.ok(
          grid.minStationStep <= grid.maxStationStep,
          `${name} minStationStep <= maxStationStep`,
        );
    }
  });
});
