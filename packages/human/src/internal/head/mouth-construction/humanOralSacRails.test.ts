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

/** Independent 60-iteration pure bisection reference for rail parity. */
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
    for (let iter: number = 0; iter < 60; ++iter) {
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
  test("matches pure bisection to <= 1e-11 m while bounding surface.point evaluations and scaling linearly", (): void => {
    const mouth: IAutoMovieHumanOralAnatomy = makeSyntheticMouth();
    const back: number = 10;
    const front: number = 58;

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
    assert.ok(
      coarse.counts.pointCalls <= 12 * 16,
      `expected <= 192 pointCalls for 16 rails (pure bisection uses ~576), got ${coarse.counts.pointCalls}`,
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

    assert.strictEqual(fine.counts.jetCalls, 0);
    assert.strictEqual(fineRails.length, 64);
    for (let k: number = 0; k < 64; ++k) {
      assert.ok(
        Math.abs(fineRails[k]! - expected[k]!) <= 1e-11,
        `rail ${k}: ${fineRails[k]} vs ${expected[k]}`,
      );
    }
    assert.ok(
      fine.counts.pointCalls <= 12 * 64,
      `expected <= 768 pointCalls for 64 rails (pure bisection uses ~2304), got ${fine.counts.pointCalls}`,
    );
    // Scaling check: 4x rail count must scale at most linearly (warm starts
    // tighten local brackets so per-rail cost stays bounded).
    assert.ok(
      fine.counts.pointCalls <= 4.2 * coarse.counts.pointCalls,
      `expected linear scaling across 16 -> 64 rails, got ${coarse.counts.pointCalls} -> ${fine.counts.pointCalls}`,
    );

    // Changed input check: shifting the surface forward updates every rail cleanly.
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
  });

  test("handles clamped all-positive and all-negative brackets in O(1) evaluations per rail", (): void => {
    const mouth: IAutoMovieHumanOralAnatomy = makeSyntheticMouth();
    const back: number = 10;
    const front: number = 58;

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
      farAhead.counts.pointCalls <= 4 * 16,
      `clamped ahead bracket should stop immediately, got ${farAhead.counts.pointCalls} calls`,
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
      farBehind.counts.pointCalls <= 4 * 16,
      `clamped behind bracket should stop immediately, got ${farBehind.counts.pointCalls} calls`,
    );
    for (const r of behindRails) {
      assert.ok(Math.abs(r - 1e-6 / 1000) <= 1e-12);
    }
  });
});
