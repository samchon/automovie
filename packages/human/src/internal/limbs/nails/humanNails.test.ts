import { nclose, throwsError } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanNail,
  IAutoMovieHumanNailPlate,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanConicSectionLimb } from "../../conic/conic-section/humanConicSectionLimb";
import { humanNailOwns } from "../../digit/nail/humanNailOwns";
import { humanNailSink } from "../../digit/nail/humanNailSink";
import { humanNailStep } from "../../digit/nail/humanNailStep";
import type { IHumanNailFoldParams } from "./IHumanNailFoldParams";
import type { IHumanNailPlateParams } from "./IHumanNailPlateParams";
import type { IHumanNailSkinGrid } from "./IHumanNailSkinGrid";
import type { IHumanNailSolverParams } from "./IHumanNailSolverParams";
import { applyHumanNailBed } from "./applyHumanNailBed";
import { buildHumanNail } from "./buildHumanNail";
import { humanNailFoldHeightWithParams } from "./humanNailFoldHeightWithParams";
import { humanNailNames } from "./humanNailNames";
import { humanNailPlateSizeWithParams } from "./humanNailPlateSizeWithParams";

/**
 * Analytical synthetic digit skin: an elliptic cylinder (`a = 8 mm` lateral,
 * `b = 6 mm` dorsal/volar so the dorsum is distinctly broader than thick) along
 * `+X` for `x <= L` closed by a half-ellipsoid cap for `x in [L, L + H]`.
 */
function syntheticDigitSkin(
  shaftLengthMm: number,
  capLengthMm: number,
  lateralRadiusMm: number,
  dorsalRadiusMm: number,
): IAutoMovieHumanNail.ISkin {
  const first: number = -4;
  const tip: number = shaftLengthMm + capLengthMm;
  return {
    first,
    tip,
    point(station: number, phase: number): AutoMovieVector3Tuple {
      const clamped: number = Math.max(first, Math.min(tip, station));
      const scale: number =
        clamped <= shaftLengthMm
          ? 1
          : Math.sqrt(
              Math.max(
                0,
                1 - ((clamped - shaftLengthMm) / capLengthMm) ** 2,
              ),
            );
      // phase 0 => dorsal (+Y), phase pi/2 => lateral (+Z).
      return [
        clamped,
        dorsalRadiusMm * scale * Math.cos(phase),
        lateralRadiusMm * scale * Math.sin(phase),
      ];
    },
  };
}

const SYNTHETIC_SOLVER: IHumanNailSolverParams = {
  skinFitRmsMm: 0.12,
  netCellPerRampHalf: 0.5,
  bedDepthOverFold: 0,
  rampHalfOverFold: 2,
  ringSamples: 180,
  bedFrameStations: 9,
};

const SYNTHETIC_PROPORTIONS: IAutoMovieHumanNail.IProportions = {
  width: 0.7,
  aspect: 0.9,
  radius: 0.65,
  thickness: 0.45,
  fold: 0.45,
  lunula: 1,
  wrap: 0.45,
};

describe("nail conic & C2 step primitives", () => {
  test("humanNailSink matches exact circular arc sagitta for quarter-circle weight 1/sqrt(2)", () => {
    const r: number = 10;
    const w: number = Math.SQRT1_2;
    assert.ok(nclose(humanNailSink(r, r, w, 0), 0, 1e-12));
    // Vertical tangent at z = r limits double-precision horizontal inversion to O(sqrt(eps_double)).
    assert.ok(nclose(humanNailSink(r, r, w, r), r, 1e-6));
    for (const z of [2, 5, 7.5, 9]) {
      const expected: number = r - Math.sqrt(r * r - z * z);
      assert.ok(nclose(humanNailSink(r, r, w, z), expected, 1e-10));
    }
  });

  test("humanNailStep satisfies C2 quintic Hermite boundary, symmetry, and monotonicity laws", () => {
    assert.strictEqual(humanNailStep(-0.5), 0);
    assert.strictEqual(humanNailStep(0), 0);
    assert.ok(nclose(humanNailStep(0.5), 0.5, 1e-12));
    assert.strictEqual(humanNailStep(1), 1);
    assert.strictEqual(humanNailStep(1.5), 1);

    let prev: number = 0;
    for (let k: number = 1; k <= 20; ++k) {
      const t: number = k / 20;
      const val: number = humanNailStep(t);
      assert.ok(val > prev);
      assert.ok(nclose(val + humanNailStep(1 - t), 1, 1e-12));
      prev = val;
    }
    // Vanishing first derivative at ends.
    const eps: number = 1e-5;
    assert.ok(humanNailStep(eps) / eps < 1e-8);
    assert.ok((1 - humanNailStep(1 - eps)) / eps < 1e-8);
  });
});

describe("humanNailFoldHeightWithParams and humanNailPlateSizeWithParams", () => {
  test("fold height vanishes on plate and outside band, is symmetric in v, and fades past free edge", () => {
    const size: IAutoMovieHumanNailPlate.ISize = {
      length: 12,
      width: 10,
      sag: 1,
      lift: 0.5,
    };
    const params: IHumanNailFoldParams = { bandMm: 2.0, heightShare: 0.05 };

    // Inside plate footprint: zero.
    assert.strictEqual(humanNailFoldHeightWithParams(size, 0.5, 0, params), 0);
    assert.strictEqual(humanNailFoldHeightWithParams(size, 0, 1, params), 0);
    // Outside band (d >= 2 mm): zero within floating-point tolerance.
    assert.ok(
      nclose(humanNailFoldHeightWithParams(size, -2 / 12, 0, params), 0, 1e-12),
    );
    assert.ok(
      nclose(
        humanNailFoldHeightWithParams(size, 0.5, 1 + 2 / 5, params),
        0,
        1e-12,
      ),
    );
    // Peak at midpoint d = band / 2 = 1 mm behind root (u = -1/12, v = 0): exact heightShare * width.
    const peakBehind: number = humanNailFoldHeightWithParams(
      size,
      -1 / 12,
      0,
      params,
    );
    assert.ok(nclose(peakBehind, params.heightShare * size.width, 1e-12));
    // Symmetry in v and fade past free edge u > 1.
    const leftSide: number = humanNailFoldHeightWithParams(
      size,
      0.5,
      -1.2,
      params,
    );
    const rightSide: number = humanNailFoldHeightWithParams(
      size,
      0.5,
      1.2,
      params,
    );
    assert.ok(nclose(leftSide, rightSide, 1e-12));
    assert.ok(leftSide > 0);
    const pastEdge: number = humanNailFoldHeightWithParams(
      size,
      1 + 1 / 12,
      1.2,
      params,
    );
    assert.ok(pastEdge > 0 && pastEdge < leftSide);
    assert.strictEqual(
      humanNailFoldHeightWithParams(size, 1 + 2 / 12, 1.2, params),
      0,
    );
  });

  test("plate size scales proportionally with injected shares and refuses invalid inputs", () => {
    const params: IHumanNailPlateParams = {
      lengthShare: 0.5,
      widthShare: 0.75,
      sagShare: 0.12,
      liftShare: 0.04,
    };
    const size: IAutoMovieHumanNailPlate.ISize = humanNailPlateSizeWithParams(
      {
        origin: [0, 0, 0],
        along: [1, 0, 0],
        normal: [0, 1, 0],
        phalanx: 20,
        width: 16,
      },
      params,
    );
    assert.ok(nclose(size.length, 10, 1e-12));
    assert.ok(nclose(size.width, 12, 1e-12));
    assert.ok(nclose(size.sag, 1.44, 1e-12));
    assert.ok(nclose(size.lift, 0.4, 1e-12));

    assert.ok(
      throwsError(
        () =>
          humanNailPlateSizeWithParams(
            {
              origin: [0, 0, 0],
              along: [1, 0, 0],
              normal: [0, 1, 0],
              phalanx: 0,
              width: 16,
            },
            params,
          ),
        "phalanx",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          humanNailFoldHeightWithParams(size, 0.5, 1.1, {
            bandMm: 0,
            heightShare: 0.05,
          }),
        "bandMm",
      ),
    );
  });
});

describe("buildHumanNail and applyHumanNailBed", () => {
  test("recovers closed-form breadth, width, proximal fold, upright symmetry, roll correction, and ownership on a synthetic digit", () => {
    const skin: IAutoMovieHumanNail.ISkin = syntheticDigitSkin(18, 8, 8, 6);
    const upright: IAutoMovieHumanNail.IFrame = {
      origin: [0, 0, 0],
      distal: [1, 0, 0],
      dorsal: [0, 1, 0],
    };
    const nail: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.synthetic",
      "nailbed.synthetic",
      upright,
      skin,
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.2,
      SYNTHETIC_SOLVER,
    );

    // Exact closed-form dimensions from the elliptic cylinder (breadth = 2 * 8 = 16 mm, tip = 26 mm).
    assert.ok(nclose(nail.readings.breadth, 16, 1e-2));
    assert.ok(
      nclose(nail.readings.width, SYNTHETIC_PROPORTIONS.width * 16, 2e-2),
    );
    assert.ok(nclose(nail.readings.tip, 26, 1e-6));
    assert.ok(Math.abs(nail.readings.roll) < 1e-3);
    assert.ok(
      nail.plan.span[0] > 0 && nail.plan.span[1] > nail.plan.span[0],
    );
    // Relief outer 3 border rings must be zero.
    assert.strictEqual(nail.bed.heights[0], 0);
    assert.strictEqual(nail.bed.heights.at(-1), 0);

    // Ownership: mid-plate dorsal point owned; palmar underside, proximal, and distal points excluded.
    const midX: number = (nail.plan.span[0] + nail.plan.span[1]) / 2;
    assert.strictEqual(humanNailOwns(nail, [midX, 6, 0]), true);
    assert.strictEqual(humanNailOwns(nail, [midX, -6, 0]), false);
    assert.strictEqual(humanNailOwns(nail, [nail.plan.span[0] - 2, 6, 0]), false);
    assert.strictEqual(humanNailOwns(nail, [27, 6, 0]), false);

    // Rolled input frame (+10 deg about distal axis): MAP roll solver turns back toward dorsal +Y.
    const tilt: number = (10 * Math.PI) / 180;
    const tilted: IAutoMovieHumanNail.IFrame = {
      origin: [0, 0, 0],
      distal: [1, 0, 0],
      dorsal: [0, Math.cos(tilt), Math.sin(tilt)],
    };
    const corrected: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.tilted",
      "nailbed.tilted",
      tilted,
      skin,
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.5,
      SYNTHETIC_SOLVER,
    );
    assert.ok(corrected.readings.roll < -0.05);
    assert.ok(corrected.frame.dorsal[1] > tilted.dorsal[1]);
  });

  test("grid-accelerated reader matches grid-free bilinear skin and falls back cleanly on mismatched grids", (): void => {
    const analytic: IAutoMovieHumanNail.ISkin = syntheticDigitSkin(
      18,
      8,
      8,
      6,
    );
    const rows: number = 61;
    const phaseSamples: number = 144;
    const first: number = analytic.first;
    const pitch: number = (analytic.tip - first) / (rows - 1);
    const twoPi: number = 2 * Math.PI;
    const net: Float64Array = new Float64Array(rows * phaseSamples * 3);
    for (let i: number = 0; i < rows; ++i) {
      const s: number = i === rows - 1 ? analytic.tip : first + pitch * i;
      const rowBase: number = i * phaseSamples;
      for (let j: number = 0; j < phaseSamples; ++j) {
        const pt: readonly [number, number, number] = analytic.point(
          s,
          (twoPi * j) / phaseSamples,
        );
        const off: number = (rowBase + j) * 3;
        net[off] = pt[0];
        net[off + 1] = pt[1];
        net[off + 2] = pt[2];
      }
    }
    const grid: IHumanNailSkinGrid = {
      net,
      rows,
      phaseSamples,
      first,
      pitch,
    };
    let baselineCalls: number = 0;
    let fastCalls: number = 0;
    function makeBilinearSkin(onCall: () => void): IAutoMovieHumanNail.ISkin {
      return {
        first,
        tip: analytic.tip,
        point(station: number, phase: number): AutoMovieVector3Tuple {
          onCall();
          const rawA: number = (station - first) / pitch;
          const a: number = rawA < 0 ? 0 : rawA > rows - 1 ? rows - 1 : rawA;
          const i: number = a >= rows - 1 ? rows - 2 : Math.floor(a);
          const s: number = a - i;
          const invS: number = 1 - s;
          const turn: number = phase / twoPi;
          const b: number = (turn - Math.floor(turn)) * phaseSamples;
          const bFloor: number = Math.floor(b);
          const j: number = bFloor % phaseSamples;
          const jNext: number = j + 1 === phaseSamples ? 0 : j + 1;
          const t: number = b - bFloor;
          const invT: number = 1 - t;
          const row0: number = i * phaseSamples;
          const row1: number = row0 + phaseSamples;
          const pOff: number = (row0 + j) * 3;
          const qOff: number = (row0 + jNext) * 3;
          const rOff: number = (row1 + j) * 3;
          const wOff: number = (row1 + jNext) * 3;
          return [
            invS * (invT * net[pOff]! + t * net[qOff]!) +
              s * (invT * net[rOff]! + t * net[wOff]!),
            invS * (invT * net[pOff + 1]! + t * net[qOff + 1]!) +
              s * (invT * net[rOff + 1]! + t * net[wOff + 1]!),
            invS * (invT * net[pOff + 2]! + t * net[qOff + 2]!) +
              s * (invT * net[rOff + 2]! + t * net[wOff + 2]!),
          ];
        },
      };
    }
    const tilt: number = (8 * Math.PI) / 180;
    const frame: IAutoMovieHumanNail.IFrame = {
      origin: [0, 0, 0],
      distal: [1, 0, 0],
      dorsal: [0, Math.cos(tilt), Math.sin(tilt)],
    };
    const baseline: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.base",
      "nailbed.base",
      frame,
      makeBilinearSkin((): void => {
        ++baselineCalls;
      }),
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      SYNTHETIC_SOLVER,
    );
    const accelerated: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.fast",
      "nailbed.fast",
      frame,
      makeBilinearSkin((): void => {
        ++fastCalls;
      }),
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      SYNTHETIC_SOLVER,
      grid,
    );

    assert.ok(baselineCalls > 10_000);
    assert.ok(
      fastCalls <= 2,
      `expected grid fast path to bypass skin.point in createReader, got ${fastCalls}`,
    );
    assert.ok(nclose(accelerated.readings.breadth, baseline.readings.breadth, 1e-6));
    assert.ok(nclose(accelerated.readings.width, baseline.readings.width, 1e-6));
    assert.ok(nclose(accelerated.readings.roll, baseline.readings.roll, 1e-6));
    assert.ok(nclose(accelerated.readings.pitch, baseline.readings.pitch, 1e-6));
    assert.ok(nclose(accelerated.readings.misfit, baseline.readings.misfit, 1e-6));
    assert.ok(
      nclose(accelerated.readings.objective, baseline.readings.objective, 1e-6),
    );
    assert.equal(
      accelerated.readings.levelling.length,
      baseline.readings.levelling.length,
    );
    for (let k: number = 0; k < baseline.readings.levelling.length; ++k) {
      assert.ok(
        nclose(
          accelerated.readings.levelling[k]![0],
          baseline.readings.levelling[k]![0],
          1e-12,
        ),
      );
      assert.ok(
        nclose(
          accelerated.readings.levelling[k]![1],
          baseline.readings.levelling[k]![1],
          1e-6,
        ),
      );
    }
    assert.equal(accelerated.bed.heights.length, baseline.bed.heights.length);
    for (let k: number = 0; k < baseline.bed.heights.length; ++k) {
      assert.ok(
        nclose(accelerated.bed.heights[k]!, baseline.bed.heights[k]!, 1e-5),
      );
    }

    // Mismatched grid descriptor must fall back silently to skin.point bisection.
    const mismatched: IHumanNailSkinGrid = { ...grid, first: first + 2 };
    const fallback: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.fallback",
      "nailbed.fallback",
      frame,
      makeBilinearSkin((): void => {}),
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      SYNTHETIC_SOLVER,
      mismatched,
    );
    assert.ok(nclose(fallback.readings.roll, baseline.readings.roll, 1e-12));
  });

  test("applyHumanNailBed attaches reliefs and scales polar cap rings for close-up strips", () => {
    const skin: IAutoMovieHumanNail.ISkin = syntheticDigitSkin(18, 8, 8, 6);
    const nail: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.synthetic",
      "nailbed.synthetic",
      { origin: [0, 0, 0], distal: [1, 0, 0], dorsal: [0, 1, 0] },
      skin,
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.2,
      SYNTHETIC_SOLVER,
    );
    const knots: number[] = [0, 10, 18];
    const family: IAutoMovieHumanConicLoft.IFamily = {
      name: "synthetic.digit",
      centres: [
        [0, 0, 0],
        [26, 0, 0],
      ],
      halves: [],
      up: [0, 1, 0],
      layout: humanConicSectionLimb(0),
      knots,
      values: Array.from({ length: 12 }, (): number[] => [8, 8, 8]),
      tips: [null, { from: 18, tip: 26, rings: 12 }],
    };

    const figureBedded: IAutoMovieHumanConicLoft.IFamily = applyHumanNailBed(
      family,
      nail,
      false,
    );
    const closeBedded: IAutoMovieHumanConicLoft.IFamily = applyHumanNailBed(
      family,
      nail,
      true,
    );
    assert.strictEqual(figureBedded.reliefs?.length, 1);
    assert.strictEqual(closeBedded.reliefs?.length, 2);
    assert.ok(closeBedded.tips![1]!.rings! >= figureBedded.tips![1]!.rings!);
    assert.deepStrictEqual(humanNailNames("ray.a"), {
      plate: "nail.ray.a",
      bed: "nailbed.ray.a",
    });
  });

  test("refuses too-short digits and invalid solver/proportion bounds", () => {
    const shortSkin: IAutoMovieHumanNail.ISkin = syntheticDigitSkin(4, 4, 8, 6);
    const frame: IAutoMovieHumanNail.IFrame = {
      origin: [0, 0, 0],
      distal: [1, 0, 0],
      dorsal: [0, 1, 0],
    };
    assert.ok(
      throwsError(
        () =>
          buildHumanNail(
            "nail.short",
            "nailbed.short",
            frame,
            shortSkin,
            SYNTHETIC_PROPORTIONS,
            0.7,
            0.2,
            SYNTHETIC_SOLVER,
          ),
        "behind it",
      ),
    );
    const skin: IAutoMovieHumanNail.ISkin = syntheticDigitSkin(18, 8, 8, 6);
    assert.ok(
      throwsError(
        () =>
          buildHumanNail(
            "nail.bad",
            "nailbed.bad",
            frame,
            skin,
            SYNTHETIC_PROPORTIONS,
            0,
            0.2,
            SYNTHETIC_SOLVER,
          ),
        "margin",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanNail(
            "nail.bad",
            "nailbed.bad",
            frame,
            skin,
            SYNTHETIC_PROPORTIONS,
            0.7,
            0.2,
            { ...SYNTHETIC_SOLVER, skinFitRmsMm: 0 },
          ),
        "skinFitRmsMm",
      ),
    );
  });
});
