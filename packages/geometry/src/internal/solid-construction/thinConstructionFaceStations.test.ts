import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { refineConstructionFacePhases } from "./refineConstructionFacePhases";
import { thinConstructionFaceStations } from "./thinConstructionFaceStations";
import type {
  IAutoMovieGeometryRealization,
} from "../../geometry/construction/IAutoMovieGeometryRealization";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/**
 * Analytic closed-form cylinder with an optional localized radial bump
 * `bump(u)` (millimetres) so sagitta bounds can be checked independently.
 */
function syntheticTube(
  name: string,
  radiusMm: (u: number) => number,
  domain: [number, number],
): IAutoMovieSolidSurface & Required<Pick<IAutoMovieSolidSurface, "point">> {
  const point = (
    u: number,
    v: number,
  ): { success: true; value: [number, number, number] } => {
    const r: number = radiusMm(u);
    return { success: true, value: [r * Math.cos(v), u, r * Math.sin(v)] };
  };
  return {
    name,
    period: 2 * Math.PI,
    domain,
    orientation: 1,
    point,
    jet: (u: number, v: number) => {
      const r: number = radiusMm(u);
      const eps: number = 1e-4;
      const dr: number = (radiusMm(u + eps) - radiusMm(u - eps)) / (2 * eps);
      return {
        success: true,
        value: {
          p: [r * Math.cos(v), u, r * Math.sin(v)],
          u: [dr * Math.cos(v), 1, dr * Math.sin(v)],
          v: [-r * Math.sin(v), 0, r * Math.cos(v)],
          uu: [0, 0, 0],
          uv: [-dr * Math.sin(v), 0, dr * Math.cos(v)],
          vv: [-r * Math.cos(v), 0, -r * Math.sin(v)],
        },
      };
    },
  };
}

describe("refineConstructionFacePhases", (): void => {
  test("prepares each station once and reuses only exact bisection probes", () => {
    const visits: number[] = [];
    const base = syntheticTube("tube", () => 10, [0, 2]);
    const surface: IAutoMovieSolidSurface = {
      ...base,
      point: (u, v) => {
        visits.push(u);
        return base.point(u, v);
      },
    };
    const nearby = Math.PI / 2 + Number.EPSILON;
    const phases = [0, Math.PI / 2, nearby, Math.PI, 1.5 * Math.PI];
    const ring = Array.from({ length: 48 }, (_, i): AutoMovieVector3Tuple =>
      [10 * Math.cos(2 * Math.PI * i / 48), 1, 10 * Math.sin(2 * Math.PI * i / 48)]);
    const read = refineConstructionFacePhases(
      surface, [0, 1, 2], phases, phases.filter((v) => v !== nearby),
      { phaseChord: 0.0006 }, new Map(), new Map([[1, ring]]),
    );
    assert.ok(read.success);
    assert.deepEqual(visits, [0, 0, 0, 0, 0, 1, 2, 2, 2, 2, 2]);
  });

  test("uses the widest original ring, closes the seam and shares columns with axial thinning", () => {
    const surface = syntheticTube("waist", (u) => u === 1 ? 100 : 25, [0, 2]);
    const phases = Array.from({ length: 128 }, (_, i) => i * Math.PI / 64);
    const base = phases.filter((_, i) => i % 8 === 0);
    const columns = new Map<number, Float64Array>();
    const spec = { phaseChord: 0.0006, stationChord: 0.0006 };
    const stations = [0, 1, 2];
    const refined = refineConstructionFacePhases(surface, stations, phases, base, spec, columns);
    assert.ok(refined.success);
    // Sagitta at 100 mm radius is 1.9215 mm for 16 sides and 0.4815 for 32.
    assert.deepEqual(refined.value, phases.filter((_, i) => i % 4 === 0));
    assert.equal(columns.size, 32);
    const thinned = thinConstructionFaceStations({
      ...surface, point: () => refuseGeometry("surface", "A sampled column was read twice."),
    }, stations, refined.value, spec, undefined, columns);
    assert.ok(thinned.success);
    assert.deepEqual(thinned.value, stations);
  });

  test("keeps an exact feature and an off-centre ridge even on a shallow open section", () => {
    const { period: _period, ...base } = syntheticTube("crease", () => 20, [0, 1]);
    const surface: IAutoMovieSolidSurface = {
      ...base,
      point: (u, v) => ({ success: true, value: [v * 1000, u, v === 0.25 ? 0.02 : 0] }),
    };
    const result = refineConstructionFacePhases(
      surface, [0, 1], [0, 0.25, 0.5, 1], [0, 1],
      { phaseChord: 0.00001, requiredPhases: [0.75] }, new Map(),
    );
    assert.ok(result.success);
    assert.ok(result.value.includes(0.25));
    assert.ok(result.value.includes(0.75));
    assert.equal(result.value[0], 0);
    assert.equal(result.value[result.value.length - 1], 1);
    const invalid = refineConstructionFacePhases(
      surface, [0, 1], [0, 1], [0, 1], { requiredPhases: [2] }, new Map(),
    );
    assert.ok(!invalid.success);
    assert.equal(invalid.errors[0]!.path, "$input.grid.crease.requiredPhases[0]");
  });
});

describe("thinConstructionFaceStations", (): void => {
  test("only sampled stations contribute ordered findings, including the failing probe", (): void => {
    const base: IAutoMovieSolidSurface = syntheticTube("tube", () => 20, [0, 2]);
    const refusal: ReturnType<typeof refuseGeometry> = refuseGeometry("surface", "missing end");
    let reads: number = 0;
    const surface: IAutoMovieSolidSurface = {
      ...base,
      get point(): NonNullable<IAutoMovieSolidSurface["point"]> {
        ++reads;
        return (u, v) => ({
          ...(u === 2 ? refusal : base.point!(u, v)),
          warnings: [{ ...refusal.errors[0]!, severity: "warning", value: u }],
        });
      },
    };
    const sampled: ReturnType<typeof thinConstructionFaceStations> =
      thinConstructionFaceStations(surface, [0, 1, 2], [0], { stationChord: 0.001 },
        new Map<number, AutoMovieVector3Tuple[]>([[1, [[20, 1, 0]]]]));
    assert.equal(reads, 2);
    assert.ok(!sampled.success);
    assert.deepEqual(sampled.errors, refusal.errors);
    assert.deepEqual(sampled.warnings?.map((finding) => finding.value), [0, 2]);
  });

  const phases: number[] = Array.from(
    { length: 32 },
    (_: unknown, k: number): number => (2 * Math.PI * k) / 32,
  );

  test("retains a one millimetre ridge between alternate draw phases", (): void => {
    const tube: IAutoMovieSolidSurface = syntheticTube("ridge", () => 20, [0, 2]);
    const surface: IAutoMovieSolidSurface = {
      ...tube,
      point: (u, v) => {
        const wave: number = Math.sin(8 * v);
        const radius: number = 20 + u * (2 - u) * wave * wave;
        return {
          success: true,
          value: [radius * Math.cos(v), u, radius * Math.sin(v)],
        };
      },
    };
    const sampled: ReturnType<typeof thinConstructionFaceStations> =
      thinConstructionFaceStations(surface, [0, 1, 2], phases, {
        stationChord: 0.00005,
      });
    assert.ok(sampled.success);
    assert.deepEqual(sampled.value, [0, 1, 2]);
  });

  test("reads each needed row once and skips rows locked by spacing", (): void => {
    const tube: IAutoMovieSolidSurface = syntheticTube("flat", () => 20, [0, 9]);
    const reads: number[] = [];
    const surface: IAutoMovieSolidSurface = {
      ...tube,
      point: (u, v) => {
        reads.push(u);
        return tube.point!(u, v);
      },
    };
    const sampled: ReturnType<typeof thinConstructionFaceStations> =
      thinConstructionFaceStations(surface, [0, 1, 2, 3, 4, 7, 9], [0], {
        stationChord: 0.00005,
        maxStationStep: 0.003,
      });
    assert.ok(sampled.success);
    assert.deepEqual(sampled.value, [0, 3, 4, 7, 9]);
    assert.deepEqual(reads, [0, 1, 2, 3]);
  });

  test("thins a flat cylinder down to maxStationStep while keeping exact endpoints", (): void => {
    const surface: IAutoMovieSolidSurface = syntheticTube(
      "cyl",
      (): number => 50,
      [0, 200],
    );
    const dense: number[] = Array.from(
      { length: 201 },
      (_: unknown, i: number): number => i,
    );
    const result = thinConstructionFaceStations(surface, dense, phases, {
      stationChord: 0.002,
      maxStationStep: 0.025,
    });
    assert.equal(result.success, true);
    if (!result.success) return;
    const kept: number[] = result.value;
    assert.equal(kept[0], 0);
    assert.equal(kept[kept.length - 1], 200);
    assert.equal(kept.length, 9);
    for (let i: number = 1; i < kept.length; ++i) {
      const gap: number = kept[i]! - kept[i - 1]!;
      assert.ok(gap > 0);
      assert.ok(gap <= 25 + 1e-9);
    }
  });

  test("preserves dense rings across a localized high-curvature window while relaxing the surrounding wall", (): void => {
    const radius = (u: number): number => {
      if (u < 120 || u > 160) return 50;
      const t: number = (u - 120) / 40;
      return 50 + 8 * Math.sin(Math.PI * t);
    };
    const surface: IAutoMovieSolidSurface = syntheticTube(
      "trunk",
      radius,
      [0, 200],
    );
    const dense: number[] = Array.from(
      { length: 201 },
      (_: unknown, i: number): number => i,
    );
    const result = thinConstructionFaceStations(surface, dense, phases, {
      stationChord: 0.004,
      maxStationStep: 0.025,
      windows: [
        {
          start: 0.12,
          end: 0.16,
          stationChord: 0.00025,
          maxStationStep: 0.005,
        },
      ],
    });
    assert.equal(result.success, true);
    if (!result.success) return;
    const kept: number[] = result.value;
    assert.equal(kept[0], 0);
    assert.equal(kept[kept.length - 1], 200);
    const outside: number[] = kept.filter((u: number): boolean => u < 120);
    const inside: number[] = kept.filter(
      (u: number): boolean => u >= 120 && u <= 160,
    );
    assert.ok(outside.length <= 7, `expected coarse outside wall, got ${outside.length}`);
    assert.ok(inside.length >= 9, `expected fine feature window, got ${inside.length}`);

    // Verify independent sagitta bound inside the feature window (0.25 mm).
    for (let i: number = 1; i < kept.length; ++i) {
      const a: number = kept[i - 1]!;
      const b: number = kept[i]!;
      if (b <= 120 || a >= 160) continue;
      const mid: number = (a + b) / 2;
      const interp: number = (radius(a) + radius(b)) / 2;
      const err: number = Math.abs(radius(mid) - interp);
      assert.ok(err <= 0.25 + 1e-6, `sagitta ${err} mm exceeded 0.25 mm window budget`);
    }
  });

  test("subdivides an overly long flat interval to satisfy maxStationStep", (): void => {
    const surface: IAutoMovieSolidSurface = syntheticTube(
      "bar",
      (): number => 20,
      [0, 100],
    );
    const result = thinConstructionFaceStations(surface, [0, 100], phases, {
      maxStationStep: 0.025,
    });
    assert.equal(result.success, true);
    if (!result.success) return;
    assert.deepEqual(result.value, [0, 25, 50, 75, 100]);
  });

  test("reuses exact matching bisect ring probes without calling surface.point while matching fresh sampling bit-identically", (): void => {
    const radius = (u: number): number =>
      40 + 6 * Math.sin((Math.PI * u) / 100);
    const baseSurface: IAutoMovieSolidSurface = syntheticTube(
      "reused",
      radius,
      [0, 100],
    );
    let pointCalls: number = 0;
    const countedSurface: IAutoMovieSolidSurface = {
      ...baseSurface,
      point: (
        u: number,
        v: number,
      ): IAutoMovieResult<
        AutoMovieVector3Tuple,
        IAutoMovieGeometryError,
        null
      > => {
        pointCalls += 1;
        return baseSurface.point!(u, v);
      },
    };
    const dense: number[] = Array.from(
      { length: 51 },
      (_: unknown, i: number): number => i * 2,
    );
    // 48 uniform phases (exact bisect probe grid) -> every selected probe matches bitwise.
    const uniform48: number[] = Array.from(
      { length: 48 },
      (_: unknown, k: number): number => (2 * Math.PI * k) / 48,
    );
    const cachedRings: Map<number, AutoMovieVector3Tuple[]> = new Map();
    for (const u of dense) {
      const ring: AutoMovieVector3Tuple[] = uniform48.map(
        (v: number): AutoMovieVector3Tuple => {
          const read: IAutoMovieResult<
            AutoMovieVector3Tuple,
            IAutoMovieGeometryError,
            null
          > = baseSurface.point!(u, v);
          assert.equal(read.success, true);
          return read.success ? read.value : [0, 0, 0];
        },
      );
      cachedRings.set(u, ring);
    }
    const spec: IAutoMovieGeometryRealization.IFaceGrid = {
      stationChord: 0.001,
      minStationStep: 0.004,
      maxStationStep: 0.02,
    };
    const fresh: ReturnType<typeof thinConstructionFaceStations> =
      thinConstructionFaceStations(
        baseSurface,
        dense,
        uniform48,
        spec,
      );
    const reused: ReturnType<typeof thinConstructionFaceStations> =
      thinConstructionFaceStations(
        countedSurface,
        dense,
        uniform48,
        spec,
        cachedRings,
      );
    assert.equal(fresh.success, true);
    assert.equal(reused.success, true);
    if (!fresh.success || !reused.success) return;
    assert.deepEqual(reused.value, fresh.value);
    assert.equal(pointCalls, 0);
  });
});
