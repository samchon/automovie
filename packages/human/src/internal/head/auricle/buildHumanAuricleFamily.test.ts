import { nclose, throwsError } from "@automovie/config";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftRelief,
  IAutoMovieViewLoft,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanConicLoft } from "../../../generation/AutoMovieHumanConicLoft";
import type { IHumanAuricleParams } from "./IHumanAuricleParams";
import { buildHumanAuricleFamily } from "./buildHumanAuricleFamily";
import { sampleHumanAuricleRelief } from "./sampleHumanAuricleRelief";

const CIRCULAR_SHOULDER: number = Math.SQRT2 - 1;

function syntheticRelief(
  name: string,
  rows: number,
  columns: number,
  startStation: number,
  endStation: number,
  valueAt: (station: number, phase: number) => number,
): IAutoMovieLoftRelief {
  const heights: number[] = new Array<number>(rows * columns).fill(0);
  const period: number = columns - 3;
  for (let r: number = 3; r < rows - 3; ++r) {
    const u: number = Math.max(0, Math.min(rows - 3, r - 1));
    const s: number = startStation + (u / (rows - 3)) * (endStation - startStation);
    for (let c: number = 0; c < period; ++c) {
      const phi: number = (2 * Math.PI * (c - 1)) / period;
      heights[r * columns + c] = valueAt(s, phi);
    }
    for (let k: number = 0; k < 3; ++k) {
      heights[r * columns + period + k] = heights[r * columns + k]!;
    }
  }
  return {
    name,
    stations: { start: startStation, end: endStation },
    phases: { start: 0, end: 2 * Math.PI },
    axis: [0, 0, 1],
    rows,
    columns,
    heights,
  };
}

function syntheticAuricleParams(
  overrides?: Partial<IHumanAuricleParams>,
): IHumanAuricleParams {
  const knots: readonly number[] = [0, 2, 4, 6, 8, 9.2, 10.4, 11.2, 11.98];
  const radii: readonly number[] = [20, 18, 15, 11, 7.5, 5.2, 2.4, 1.0, 0.08];
  const values: number[][] = [
    radii.map((r: number): number => r),
    radii.map((): number => 0),
    radii.map((): number => 0),
    radii.map((r: number): number => r),
    radii.map((r: number): number => -r),
    radii.map((): number => 0),
    radii.map((): number => 0),
    radii.map((r: number): number => -r),
    radii.map((): number => CIRCULAR_SHOULDER),
    radii.map((): number => CIRCULAR_SHOULDER),
    radii.map((): number => CIRCULAR_SHOULDER),
    radii.map((): number => CIRCULAR_SHOULDER),
  ];
  const radiusRelief: IAutoMovieLoftRelief = {
    name: "ear.radius",
    stations: { start: -2, end: 12 },
    phases: { start: -Math.PI, end: Math.PI },
    axis: [1, 0, 0],
    turn: [0, 1, 0],
    rows: 24,
    columns: 35,
    heights: new Array<number>(24 * 35).fill(0),
  };
  // Outer concha wall stands higher than the pole while an uncompensated floor dips gently.
  const heightRelief: IAutoMovieLoftRelief = syntheticRelief(
    "ear.height",
    40,
    35,
    -2,
    12,
    (s: number, phi: number): number => {
      if (s <= 0) return 0;
      const wall: number = Math.max(0, 10.8 - s) * 0.65;
      const ripple: number = 0.25 * Math.sin(phi) * Math.max(0, 1 - s / 11);
      return wall + ripple;
    },
  );
  return {
    name: "ear",
    centres: [
      [0, 0, 0],
      [0, 0, 12],
    ],
    up: [1, 0, 0],
    knots,
    values,
    pitch: 1.0,
    turn: 0.2,
    radiusRelief,
    heightRelief,
    poleAxis: [0, 0, 1],
    conchaFloor: {
      poleStationMm: 10.8,
      capLengthMm: 0.004,
      capRadiusMm: 0.18,
      capRings: 5,
      blendStartStationMm: 9.2,
      coreStartStationMm: 10.0,
      bowlCurvaturePerMm: 0.25,
      poleReliefRows: 48,
      poleReliefColumns: 35,
    },
    ...overrides,
  };
}

describe("buildHumanAuricleFamily", () => {
  test("preserves outer knots <= blendStart, remaps terminal knots monotonically, and lofts with zero diagnostics", () => {
    const params: IHumanAuricleParams = syntheticAuricleParams();
    const family: IAutoMovieHumanConicLoft.IFamily =
      buildHumanAuricleFamily(params);

    // Knots at or before blendStartStationMm are bit-for-bit preserved.
    for (let i: number = 0; i < params.knots.length; ++i) {
      if (params.knots[i]! <= params.conchaFloor.blendStartStationMm) {
        assert.strictEqual(family.knots[i], params.knots[i]);
      }
    }
    // Remapped knots strictly increase and end at poleStationMm - capLengthMm.
    for (let i: number = 1; i < family.knots.length; ++i) {
      assert.ok(family.knots[i]! > family.knots[i - 1]!);
    }
    assert.ok(
      nclose(
        family.knots.at(-1)!,
        params.conchaFloor.poleStationMm - params.conchaFloor.capLengthMm,
        1e-12,
      ),
    );
    // Terminal section is an exact circle of radius capRadiusMm.
    const last: number = family.knots.length - 1;
    assert.strictEqual(family.values[0]![last], params.conchaFloor.capRadiusMm);
    assert.strictEqual(family.values[3]![last], params.conchaFloor.capRadiusMm);
    assert.strictEqual(
      family.values[4]![last],
      -params.conchaFloor.capRadiusMm,
    );
    assert.strictEqual(
      family.values[7]![last],
      -params.conchaFloor.capRadiusMm,
    );
    for (let row: number = 8; row < 12; ++row) {
      assert.ok(nclose(family.values[row]![last]!, CIRCULAR_SHOULDER, 1e-12));
    }

    // All three reliefs evaluate to zero at the collapsed pole for admitPole compliance.
    assert.strictEqual(family.reliefs?.length, 3);
    for (const relief of family.reliefs!) {
      for (let k: number = 0; k < 8; ++k) {
        const phi: number = (2 * Math.PI * k) / 8;
        assert.strictEqual(
          sampleHumanAuricleRelief(
            relief,
            params.conchaFloor.poleStationMm,
            phi,
          ),
          0,
        );
      }
    }

    // The constructed family lofts cleanly through the engine conic loft with zero diagnostics.
    const stations: number[] = Array.from(
      { length: 24 },
      (_: unknown, i: number): number =>
        (i / 23) * (params.conchaFloor.poleStationMm - params.conchaFloor.capLengthMm),
    );
    const lofted: IAutoMovieViewLoft.IResult =
      AutoMovieHumanConicLoft.create(family, stations);
    assert.strictEqual(lofted.diagnostics.length, 0);
    assert.ok(lofted.surface !== null);
  });

  test("produces a strictly concave concha floor (z >= z_pole and dz/ds <= 0 toward pole) across every phase", () => {
    const params: IHumanAuricleParams = syntheticAuricleParams();
    const family: IAutoMovieHumanConicLoft.IFamily =
      buildHumanAuricleFamily(params);
    const heightRelief: IAutoMovieLoftRelief = family.reliefs![1]!;
    const poleRelief: IAutoMovieLoftRelief = family.reliefs![2]!;
    const zPole: number = params.conchaFloor.poleStationMm;
    const sCore: number = params.conchaFloor.coreStartStationMm;

    // Sample stations from the inner core inward toward the pole; as s approaches poleStationMm
    // (radius decreasing to 0), realized outward axial position z(s, phi) decreases monotonically to z_pole.
    const stations: readonly number[] = [
      sCore,
      sCore + 0.15,
      sCore + 0.3,
      sCore + 0.45,
      sCore + 0.6,
      zPole,
    ];
    for (let k: number = 0; k < 12; ++k) {
      const phi: number = (2 * Math.PI * k) / 12;
      let prevZ: number = Infinity;
      for (const s of stations) {
        const z: number =
          s +
          sampleHumanAuricleRelief(heightRelief, s, phi) +
          sampleHumanAuricleRelief(poleRelief, s, phi);
        assert.ok(
          z >= zPole - 1e-6,
          `concha floor dipped deeper than pole: s=${s} phi=${phi} z=${z} zPole=${zPole}`,
        );
        assert.ok(
          z <= prevZ + 1e-4,
          `concha floor rose convexly toward pole: s=${s} phi=${phi} z=${z} prevZ=${prevZ}`,
        );
        prevZ = z;
      }
    }
  });

  test("recovers first-harmonic tangent-plane tilt by Fourier projection when tangentPlaneCoupling > 0", () => {
    const tiltSlope: number = 0.4;
    const tiltAngle: number = -Math.PI / 4;
    const base: IHumanAuricleParams = syntheticAuricleParams();
    const tiltedHeight: IAutoMovieLoftRelief = syntheticRelief(
      "ear.height.tilted",
      40,
      35,
      -2,
      12,
      (s: number, phi: number): number => {
        if (s <= 0) return 0;
        // Linear radius profile near s = 9.2..10.8 has r ~ 5.2 -> 0.18 mm.
        const approxR: number = Math.max(0, (11.2 - s) * 2.5);
        return (
          10.8 -
          s +
          tiltSlope * approxR * Math.cos(phi - tiltAngle) +
          0.1 * approxR * approxR
        );
      },
    );
    const params: IHumanAuricleParams = {
      ...base,
      heightRelief: tiltedHeight,
      conchaFloor: {
        ...base.conchaFloor,
        tangentPlaneCoupling: 1,
      },
    };
    const family: IAutoMovieHumanConicLoft.IFamily =
      buildHumanAuricleFamily(params);
    const heightRelief: IAutoMovieLoftRelief = family.reliefs![1]!;
    const poleRelief: IAutoMovieLoftRelief = family.reliefs![2]!;
    const sCore: number = params.conchaFloor.coreStartStationMm + 0.3;
    const zHigh: number =
      sCore +
      sampleHumanAuricleRelief(heightRelief, sCore, tiltAngle) +
      sampleHumanAuricleRelief(poleRelief, sCore, tiltAngle);
    const zLow: number =
      sCore +
      sampleHumanAuricleRelief(heightRelief, sCore, tiltAngle + Math.PI) +
      sampleHumanAuricleRelief(poleRelief, sCore, tiltAngle + Math.PI);
    assert.ok(
      zHigh > zLow + 0.5,
      `expected tilted concha floor to preserve orientation along tiltAngle (zHigh=${zHigh}, zLow=${zLow})`,
    );
    assert.ok(
      nclose((zHigh + zLow) / 2, params.conchaFloor.poleStationMm, 0.5),
      `expected azimuthal mean near poleStationMm`,
    );
  });

  test("refuses invalid knot ordering, negative curvature, or inverted concha-floor windows", () => {
    assert.ok(
      throwsError(
        () =>
          buildHumanAuricleFamily(
            syntheticAuricleParams({
              conchaFloor: {
                ...syntheticAuricleParams().conchaFloor,
                bowlCurvaturePerMm: -0.1,
              },
            }),
          ),
        "bowlCurvaturePerMm",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanAuricleFamily(
            syntheticAuricleParams({
              conchaFloor: {
                ...syntheticAuricleParams().conchaFloor,
                coreStartStationMm: 9.0,
              },
            }),
          ),
        "blendStart < coreStart",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanAuricleFamily(
            syntheticAuricleParams({
              conchaFloor: {
                ...syntheticAuricleParams().conchaFloor,
                capRadiusMm: 0,
              },
            }),
          ),
        "capLengthMm and capRadiusMm",
      ),
    );
  });
});
