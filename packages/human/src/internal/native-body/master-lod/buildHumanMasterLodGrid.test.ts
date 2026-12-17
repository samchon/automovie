import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieConstructionNode,
  IAutoMovieConstructionPort,
  IAutoMovieConstructionRealization,
} from "@automovie/interface";

import type { IHumanMasterLodFaceSpec } from "./IHumanMasterLodFaceSpec";
import type { IHumanMasterLodGrid } from "./IHumanMasterLodGrid";
import { buildHumanMasterLodGrid } from "./buildHumanMasterLodGrid";
import { resolveHumanMasterLodGrid } from "./resolveHumanMasterLodGrid";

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

  test("moves overlapping budgets with the trunk and both live lid ports", (): void => {
    const host: IAutoMovieConstructionNode = { type: "source", name: "wall", source: "wall" };
    function lid(parent: IAutoMovieConstructionNode, side: 1 | -1, station: number): IAutoMovieConstructionPort {
      const name: string = side === 1 ? "lid" : "lid.mirror";
      return {
        type: "port", name: "cut." + name, host: parent, hostFace: "wall",
        part: { type: "source", name, source: name }, partFace: name, band: "band." + name,
        loop: { centre: { station, phase: side }, semi: { stationMetres: 0.005, phaseRadians: 0.2 }, sense: side },
        partEnd: "top", rail: 0.001, count: 16, rows: 4,
      };
    }
    const detail: NonNullable<IHumanMasterLodGrid["windows"]>[number] = {
      start: 0.76, end: 0.8, stationChord: 0.00025, maxStationStep: 0.003,
      ports: ["lid", "lid.mirror"],
    };
    const spec: Record<string, IHumanMasterLodGrid> = {
      wall: { ...syntheticSpec.trunk, windows: [syntheticSpec.trunk.windows![0]!, detail] },
    };
    for (const scale of [1, 1.5]) {
      const root: IAutoMovieConstructionNode = lid(lid(host, 1, 0.79 * scale), -1, 0.8 * scale);
      const grid: ReturnType<typeof resolveHumanMasterLodGrid> = resolveHumanMasterLodGrid(spec, "wall", (name: string, mm: number): number => {
        assert.equal(name, "wall");
        return mm * scale;
      }, root);
      const windows: readonly IAutoMovieConstructionRealization.IFaceGridWindow[] = grid.get("wall")!.windows!;
      // Four binary64 roundings for mm conversion, scaling and centring.
      const eps: number = 8 * Number.EPSILON;
      assert.ok(Math.abs(windows[0]!.start - 0.7 * scale) < eps);
      assert.ok(Math.abs(windows[0]!.end - 0.84 * scale) < eps);
      assert.ok(Math.abs(windows[1]!.start - 0.77 * scale) < eps);
      assert.ok(Math.abs(windows[1]!.end - 0.82 * scale) < eps);
      assert.equal(windows[1]!.stationChord, detail.stationChord);
      assert.equal(windows[1]!.maxStationStep, detail.maxStationStep);
    }
    const wide: IAutoMovieConstructionPort = lid(lid(host, 1, 0.76), -1, 0.76);
    wide.loop.semi.stationMetres = 0.04;
    const expanded: ReturnType<typeof resolveHumanMasterLodGrid> =
      resolveHumanMasterLodGrid(spec, "wall", (_: string, s: number): number => s, wide);
    assert.ok(Math.abs(expanded.get("wall")!.windows![1]!.start - 0.72) < 8 * Number.EPSILON);
    // A doubled radial share reaches 80 mm either side of the centre.
    // The centre line adds 10 mm at both station extrema.
    wide.loop.shapeSampling = "source";
    wide.loop.shape = [2, 2, 2, 2];
    wide.loop.bend = [0, 0.01, 0];
    const bent: IAutoMovieConstructionRealization.IFaceGridWindow =
      resolveHumanMasterLodGrid(spec, "wall", (_: string, s: number): number => s, wide)
        .get("wall")!.windows![1]!;
    assert.ok(bent.start <= 0.69 + 8 * Number.EPSILON);
    assert.ok(bent.end >= 0.85 - 8 * Number.EPSILON);
    assert.throws(() => resolveHumanMasterLodGrid(spec, "wall", (_: string, s: number): number => s, host), /lid/);
    assert.throws(() => resolveHumanMasterLodGrid(spec, "wall", (): number => NaN, host), /interval/);
  });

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
