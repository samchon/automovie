import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanMouthConstruction,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanMouthCreate } from "../mouth/humanMouthCreate";
import { humanMouthVestibuleWall } from "../mouth/humanMouthVestibuleWall";
import { humanOralSacRails } from "./humanOralSacRails";

/** Synthetic adult mouth inputs with no specimen constants. */
function makeSyntheticMouth(): IAutoMovieHumanOralAnatomy {
  const inputs: IAutoMovieHumanMouthConstruction.IInputs = {
    stomion: 0,
    width: 25,
    upper: 8,
    lower: 10,
    gap: 0,
    subnasale: 20,
    menton: [65, -45],
    cervical: [40, -45],
    sex: 0,
    gonion: 0,
    jaw: [-90, 20],
    contact: (u: number): number => -1.5 * u * u,
    front: (y: number, z: number): number =>
      90 - (z * z) / 60 - (y * y) / 200,
  };
  return humanMouthCreate(inputs, { aperture: false }).mouth;
}

/**
 * Analytic smooth closed parabolic oral-sac surface with deterministic
 * `point` and `jet` call counters (zero test-only production parameters).
 */
function makeCountingSacSurface(
  back: number,
  front: number,
  xShift: number = 0,
): {
  readonly surface: IAutoMovieSolidSurface;
  readonly counts: { pointCalls: number; jetCalls: number };
} {
  const counts: { pointCalls: number; jetCalls: number } = {
    pointCalls: 0,
    jetCalls: 0,
  };
  const span: number = front - back;
  function evaluate(station: number, phase: number): AutoMovieVector3Tuple {
    const u: number = Math.max(0, Math.min(1, (station - back) / span));
    const radial: number = 28 * Math.sqrt(Math.max(0, 1 - u * u));
    const z: number = radial * Math.cos(phase);
    const y: number = 0.65 * radial * Math.sin(phase);
    const x: number =
      xShift + 62 + 34 * u - 1.2 * Math.cos(2 * phase) * (1 - u);
    return [x, y, z];
  }
  const surface: IAutoMovieSolidSurface = {
    name: "synthetic.sac",
    orientation: 1,
    period: 2 * Math.PI,
    domain: [back, front],
    point: (
      station: number,
      phase: number,
    ): IAutoMovieResult<
      AutoMovieVector3Tuple,
      IAutoMovieGeometryError,
      null
    > => {
      ++counts.pointCalls;
      return { success: true, value: evaluate(station, phase) };
    },
    jet: (station: number, phase: number) => {
      ++counts.jetCalls;
      return {
        success: true,
        value: {
          p: evaluate(station, phase),
          u: [1, 0, 0],
          v: [0, 0, 1],
          uu: [0, 0, 0],
          uv: [0, 0, 0],
          vv: [0, 0, 0],
        },
      };
    },
  };
  return { surface, counts };
}

/**
 * Independent pure-bisection reference matching the original `1e-9 mm`
 * stopping rule (`Math.ceil(log2((front - back) / 1e-9))` calls per rail).
 */
function referenceBisectRails(
  surface: IAutoMovieSolidSurface,
  mouth: IAutoMovieHumanOralAnatomy,
  back: number,
  front: number,
  count: number,
): number[] {
  const out: number[] = [];
  for (let k: number = 0; k < count; ++k) {
    const phase: number = (2 * Math.PI * k) / count;
    let low: number = back;
    let high: number = front - 1e-6;
    while (high - low > 1e-9) {
      const mid: number = (low + high) / 2;
      const sample: IAutoMovieResult<
        AutoMovieVector3Tuple,
        IAutoMovieGeometryError,
        null
      > = surface.point!(mid, phase);
      assert.ok(sample.success);
      const p: AutoMovieVector3Tuple = sample.value;
      if (p[0] - humanMouthVestibuleWall(mouth, p[2]) > 0) high = mid;
      else low = mid;
    }
    out.push((front - (low + high) / 2) / 1000);
  }
  return out;
}

describe("humanOralSacRails", (): void => {
  test("identical multi-crossing sections select the same rail after different neighbours", (): void => {
    const mouth: IAutoMovieHumanOralAnatomy = makeSyntheticMouth();
    const wall: number = mouth.vestibule.x;
    const surface: IAutoMovieSolidSurface = {
      ...makeCountingSacSurface(0, 10).surface,
      point(station: number, phase: number): IAutoMovieResult<
        AutoMovieVector3Tuple,
        IAutoMovieGeometryError,
        null
      > {
        // The single crossings at 0 and pi flank identical sections with
        // three roots at 1, 4 and 8 mm at both quarter turns.
        const offset: number =
          phase === 0
            ? station - 1
            : phase === Math.PI
              ? station - 8
              : (station - 1) * (station - 4) * (station - 8);
        return { success: true, value: [wall + offset, 0, 0] };
      },
    };
    const rails: number[] = humanOralSacRails(surface, mouth, 0, 10, 4);
    assert.ok(Math.abs(rails[0]! - 0.009) <= 1e-12);
    assert.ok(Math.abs(rails[2]! - 0.002) <= 1e-12);
    assert.ok(Math.abs(rails[1]! - rails[3]!) <= 1e-12);
    assert.ok([0.009, 0.006, 0.002].some(
      (root: number): boolean => Math.abs(rails[1]! - root) <= 1e-12,
    ));
  });

  test("matches pure bisection to <= 1e-11 m with derived Brent call bounds, >= 3x reduction over bisection, and no stale state across mutations", (): void => {
    const mouth: IAutoMovieHumanOralAnatomy = makeSyntheticMouth();
    const back: number = 10;
    const front: number = 58;
    // Exact pure-bisection evaluation count per rail over span 48 mm at 1e-9 mm:
    // ceil(log2(48 / 1e-9)) = 36 evaluations per rail.
    const expectedBisectPerRail: number = Math.ceil(
      Math.log2((front - 1e-6 - back) / 1e-9),
    );

    const coarse: ReturnType<typeof makeCountingSacSurface> =
      makeCountingSacSurface(back, front);
    const coarseRails: number[] = humanOralSacRails(
      coarse.surface,
      mouth,
      back,
      front,
      16,
    );
    assert.strictEqual(
      coarse.counts.jetCalls,
      0,
      "must never invoke 2nd-order surface.jet when surface.point is present",
    );
    // Retain the same aggregate work budget after removing warm starts.
    const coarseUpperBound: number = 14 + 10 * (16 - 1);
    assert.ok(
      coarse.counts.pointCalls <= coarseUpperBound,
      `expected <= ${coarseUpperBound} pointCalls for 16 rails, got ${coarse.counts.pointCalls}`,
    );

    const fine: ReturnType<typeof makeCountingSacSurface> =
      makeCountingSacSurface(back, front);
    const fineRails: number[] = humanOralSacRails(
      fine.surface,
      mouth,
      back,
      front,
      64,
    );
    const refSurface: ReturnType<typeof makeCountingSacSurface> =
      makeCountingSacSurface(back, front);
    const expected: number[] = referenceBisectRails(
      refSurface.surface,
      mouth,
      back,
      front,
      64,
    );
    assert.strictEqual(
      refSurface.counts.pointCalls,
      expectedBisectPerRail * 64,
      "reference pure bisection must perform exact log2(span / 1e-9) steps per rail",
    );

    assert.strictEqual(fine.counts.jetCalls, 0);
    assert.strictEqual(fineRails.length, 64);
    for (let k: number = 0; k < 64; ++k) {
      assert.ok(
        Math.abs(fineRails[k]! - expected[k]!) <= 1e-11,
        `rail ${k}: ${fineRails[k]} vs ${expected[k]}`,
      );
    }
    const fineUpperBound: number = 14 + 10 * (64 - 1);
    assert.ok(
      fine.counts.pointCalls <= fineUpperBound,
      `expected <= ${fineUpperBound} pointCalls for 64 rails, got ${fine.counts.pointCalls}`,
    );
    // Direct baseline comparison (SciPy test_zeros pattern): independent Brent
    // must evaluate less than one third as many surface points as exact 1e-9
    // pure bisection on the identical surface.
    assert.ok(
      fine.counts.pointCalls * 3 < refSurface.counts.pointCalls,
      `expected > 3x reduction vs pure bisection (${refSurface.counts.pointCalls}), got ${fine.counts.pointCalls}`,
    );
    // Linear scaling across a fourfold increase in rail count.
    assert.ok(
      fine.counts.pointCalls <= 4 * coarse.counts.pointCalls,
      `expected sublinear-to-linear scaling across 16 -> 64 rails, got ${coarse.counts.pointCalls} -> ${fine.counts.pointCalls}`,
    );

    // Changed input & in-place mutation checks: shifting the surface or mutating
    // `mouth.vestibule.x` in place must immediately reflect in the next call
    // with zero stale cross-call root state.
    const shifted: ReturnType<typeof makeCountingSacSurface> =
      makeCountingSacSurface(back, front, 4);
    const shiftedRails: number[] = humanOralSacRails(
      shifted.surface,
      mouth,
      back,
      front,
      16,
    );
    for (let k: number = 0; k < 16; ++k) {
      assert.ok(
        shiftedRails[k]! > coarseRails[k]!,
        `forward-shifted surface must place rail ${k} farther back from front`,
      );
    }
    const mutatedMouth: IAutoMovieHumanOralAnatomy = makeSyntheticMouth();
    mutatedMouth.vestibule.x -= 3;
    const afterMutationSurface: ReturnType<typeof makeCountingSacSurface> =
      makeCountingSacSurface(back, front);
    const mutatedRails: number[] = humanOralSacRails(
      afterMutationSurface.surface,
      mutatedMouth,
      back,
      front,
      16,
    );
    for (let k: number = 0; k < 16; ++k) {
      assert.ok(
        mutatedRails[k]! > coarseRails[k]!,
        `mutated vestibule.x must shift rail ${k} farther back from front`,
      );
    }
  });

  test("handles clamped all-positive and all-negative brackets in 2 evaluations per rail", (): void => {
    const mouth: IAutoMovieHumanOralAnatomy = makeSyntheticMouth();
    const back: number = 10;
    const front: number = 58;
    const clampedUpperBound: number = 2 * 16;

    const farAhead: ReturnType<typeof makeCountingSacSurface> =
      makeCountingSacSurface(back, front, 100);
    const aheadRails: number[] = humanOralSacRails(
      farAhead.surface,
      mouth,
      back,
      front,
      16,
    );
    assert.ok(
      farAhead.counts.pointCalls <= clampedUpperBound,
      `clamped ahead bracket should use <= ${clampedUpperBound} calls, got ${farAhead.counts.pointCalls}`,
    );
    for (const r of aheadRails) {
      assert.ok(Math.abs(r - (front - back) / 1000) <= 1e-12);
    }

    const farBehind: ReturnType<typeof makeCountingSacSurface> =
      makeCountingSacSurface(back, front, -100);
    const behindRails: number[] = humanOralSacRails(
      farBehind.surface,
      mouth,
      back,
      front,
      16,
    );
    assert.ok(
      farBehind.counts.pointCalls <= clampedUpperBound,
      `clamped behind bracket should use <= ${clampedUpperBound} calls, got ${farBehind.counts.pointCalls}`,
    );
    for (const r of behindRails) {
      assert.ok(Math.abs(r - 1e-6 / 1000) <= 1e-12);
    }
  });
});
