import { nclose, throwsError } from "@automovie/config";
import { AutoMovieCoreLoftPoint } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanNail,
  IAutoMovieHumanNailPlate,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewLoft,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanConicLoftResolver } from "../../conic/conic-loft/IHumanConicLoftResolver";
import { humanConicLoftCreate } from "../../conic/conic-loft/humanConicLoftCreate";
import { humanConicLoftPart } from "../../conic/conic-loft/humanConicLoftPart";
import { humanConicLoftResolver } from "../../conic/conic-loft/humanConicLoftResolver";
import { humanConicSectionBilateral } from "../../conic/conic-section/humanConicSectionBilateral";
import { humanConicSectionLimb } from "../../conic/conic-section/humanConicSectionLimb";
import { humanNailOwns } from "../../digit/nail/humanNailOwns";
import { humanNailSink } from "../../digit/nail/humanNailSink";
import { humanNailStep } from "../../digit/nail/humanNailStep";
import { humanCalibratedSection } from "../../result/humanCalibratedSection";
import type { IHumanDigitNailResult } from "./IHumanDigitNailResult";
import type { IHumanDigitNailRow } from "./IHumanDigitNailRow";
import type { IHumanDigitNailsParams } from "./IHumanDigitNailsParams";
import type { IHumanNailFoldParams } from "./IHumanNailFoldParams";
import type { IHumanNailPlateParams } from "./IHumanNailPlateParams";
import type { IHumanNailSkinGrid } from "./IHumanNailSkinGrid";
import type { IHumanNailSolverParams } from "./IHumanNailSolverParams";
import type { IHumanResolvedDigitNailParams } from "./IHumanResolvedDigitNailParams";
import { applyHumanNailBed } from "./applyHumanNailBed";
import { buildHumanDigitNail } from "./buildHumanDigitNail";
import { buildHumanNail } from "./buildHumanNail";
import { humanNailFoldHeightWithParams } from "./humanNailFoldHeightWithParams";
import { humanNailPlateSizeWithParams } from "./humanNailPlateSizeWithParams";
import { humanNailSinkClosedForm } from "./humanNailSinkClosedForm";
import { isUsableHumanNailSkinGrid } from "./isUsableHumanNailSkinGrid";
import { prepareHumanNailSkinGrid } from "./prepareHumanNailSkinGrid";
import { resolveHumanDigitNailParams } from "./resolveHumanDigitNailParams";
import { sampleSplineLoftGrid } from "./sampleSplineLoftGrid";
import { sampleViewPartGrid } from "./sampleViewPartGrid";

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

  test("humanNailSinkClosedForm matches exact circular arc, Citardauq endpoints, A = 0 transitions, and humanNailSink", (): void => {
    const r: number = 10;
    const wCircle: number = Math.SQRT1_2;
    assert.strictEqual(Object.is(humanNailSinkClosedForm(r, r, wCircle, 0), 0), true);
    assert.strictEqual(Object.is(humanNailSinkClosedForm(r, r, wCircle, -0), 0), true);
    assert.strictEqual(humanNailSinkClosedForm(r, r, wCircle, -1), 0);
    assert.strictEqual(humanNailSinkClosedForm(r, r, wCircle, r), r);
    assert.strictEqual(humanNailSinkClosedForm(r, r, wCircle, r + 1), r);
    assert.strictEqual(humanNailSinkClosedForm(0, r, wCircle, 0), 0);
    assert.strictEqual(humanNailSinkClosedForm(r, 0, wCircle, 5), 0);

    // Exact circular sagitta across interior and near-vertical-tangent endpoints.
    for (const z of [1e-9, 2, 5, 7.5, 9, r * (1 - 1e-12)]) {
      const expected: number = r - Math.sqrt((r - z) * (r + z));
      assert.ok(nclose(humanNailSinkClosedForm(r, r, wCircle, z), expected, 1e-12));
    }

    // Weight sweep including the quadratic A = 0 singularity u = (1 - 2w) / (2 - 2w)
    // and extreme solver bounds [0.03/0.97, 0.85/0.15].
    const weights: readonly number[] = [0.03 / 0.97, 0.25, 0.5, wCircle, 1, 2, 0.85 / 0.15];
    const side: number = 8;
    const drop: number = 3.2;
    for (const w of weights) {
      // Interior offsets where dz/dt is well-conditioned: exact parity with 48-step bisection.
      const interiorOffsets: number[] = [0, 1e-10, 0.5, 2.5, 5.5];
      if (w < 0.5) {
        const uSingularity: number = (1 - 2 * w) / (2 - 2 * w);
        interiorOffsets.push(side * uSingularity);
      }
      for (const z of interiorOffsets) {
        const closed: number = humanNailSinkClosedForm(side, drop, w, z);
        const bisected: number = humanNailSink(side, drop, w, z);
        assert.ok(nclose(closed, bisected, 1e-10));
      }
      // At z = side (vertical tangent dz/dt = 0), 48-step bisection stalls at O(sqrt(eps_double))
      // while the closed-form Citardauq root returns exact `drop` and near-endpoint values satisfy
      // the forward conic identity to machine precision.
      assert.strictEqual(humanNailSinkClosedForm(side, drop, w, side), drop);
      const nearEndZ: number = side * (1 - 1e-12);
      const nearEndY: number = humanNailSinkClosedForm(side, drop, w, nearEndZ);
      assert.ok(nearEndY > 0 && nearEndY < drop);
      const nearEndBisected: number = humanNailSink(side, drop, w, nearEndZ);
      assert.ok(nclose(nearEndY, nearEndBisected, 1e-6));
      // Forward conic reconstruction check: verify z(t) and y(t) consistency across interior t.
      for (const t of [0.1, 0.4, 0.75, 0.99]) {
        const omt: number = 1 - t;
        const denom: number = omt * omt + 2 * w * t * omt + t * t;
        const zFwd: number = (side * (2 * w * t * omt + t * t)) / denom;
        const yFwd: number = (drop * t * t) / denom;
        assert.ok(nclose(humanNailSinkClosedForm(side, drop, w, zFwd), yFwd, 1e-12));
      }
    }
    // Limit w = 0: z/side = t^2 / ((1-t)^2 + t^2) => y = drop * u.
    assert.ok(nclose(humanNailSinkClosedForm(side, drop, 0, side * 0.3), drop * 0.3, 1e-12));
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

  test("a partial final ring block retains level crests across the seam", () => {
    const skin: IAutoMovieHumanNail.ISkin = syntheticDigitSkin(18, 8, 8, 6);
    const samples: number = 74;
    // Move a dorsal crossing into the wrap edge by cycling the same polygon.
    for (const offset of [0, 10, 65]) {
      const angle: number = (2 * Math.PI * offset) / samples;
      const nail: IAutoMovieHumanNail.INail = buildHumanNail(
        "nail.seam",
        "nailbed.seam",
        { origin: [0, 0, 0], distal: [1, 0, 0], dorsal: [0, 1, 0] },
        {
          ...skin,
          point: (
            station: number,
            phase: number,
          ): Readonly<AutoMovieVector3Tuple> => skin.point(station, phase + angle),
        },
        SYNTHETIC_PROPORTIONS,
        0.7,
        0.2,
        { ...SYNTHETIC_SOLVER, ringSamples: samples },
      );
      // The eccentric cylinder is mirror-symmetric about its dorsal axis.
      assert.ok(Math.abs(nail.readings.roll) < 1e-3);
      assert.ok(Math.abs(nail.readings.levelling[12]![1]) < 1e-3);
    }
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
    // Independent reference bilinear oracle (explicit modular wrap + 4-corner weights;
    // deliberately shares zero code with the prepared reader).
    function independentBilinearOracle(
      sourceGrid: IHumanNailSkinGrid,
      station: number,
      phase: number,
    ): AutoMovieVector3Tuple {
      const maxRow: number = sourceGrid.rows - 1;
      const rawRow: number = (station - sourceGrid.first) / sourceGrid.pitch;
      const clampedRow: number = Math.max(0, Math.min(maxRow, rawRow));
      const r0: number = Math.min(maxRow - 1, Math.floor(clampedRow));
      const r1: number = r0 + 1;
      const u: number = clampedRow - r0;
      const wrappedPhase: number = ((phase % twoPi) + twoPi) % twoPi;
      const colCoord: number = (wrappedPhase / twoPi) * sourceGrid.phaseSamples;
      const c0: number = Math.floor(colCoord) % sourceGrid.phaseSamples;
      const c1: number = (c0 + 1) % sourceGrid.phaseSamples;
      const v: number = colCoord - Math.floor(colCoord);
      const w00: number = (1 - u) * (1 - v);
      const w01: number = (1 - u) * v;
      const w10: number = u * (1 - v);
      const w11: number = u * v;
      const i00: number = (r0 * sourceGrid.phaseSamples + c0) * 3;
      const i01: number = (r0 * sourceGrid.phaseSamples + c1) * 3;
      const i10: number = (r1 * sourceGrid.phaseSamples + c0) * 3;
      const i11: number = (r1 * sourceGrid.phaseSamples + c1) * 3;
      const gNet: Float64Array = sourceGrid.net;
      return [
        w00 * gNet[i00]! + w01 * gNet[i01]! + w10 * gNet[i10]! + w11 * gNet[i11]!,
        w00 * gNet[i00 + 1]! + w01 * gNet[i01 + 1]! + w10 * gNet[i10 + 1]! + w11 * gNet[i11 + 1]!,
        w00 * gNet[i00 + 2]! + w01 * gNet[i01 + 2]! + w10 * gNet[i10 + 2]! + w11 * gNet[i11 + 2]!,
      ];
    }

    // Bisection approaches one station along a fixed phase. Once inside a
    // cell, each refinement should reuse its two interpolated endpoints.
    let reads: number = 0;
    const counted: IHumanNailSkinGrid = {
      ...grid,
      net: new Proxy(net, {
        get(target: Float64Array, key: string | symbol): unknown {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key);
        },
      }),
    };
    const sample: ReturnType<typeof prepareHumanNailSkinGrid> =
      prepareHumanNailSkinGrid(counted);
    for (const [row, phase] of [[4, -0.01], [5, -0.01], [5, 0.01]] as const) {
      let firstReads: number = 0;
      for (const fraction of [0.5, 0.75, 0.625, 0.6875]) {
        const s: number = first + (row + fraction) * pitch;
        const point: AutoMovieVector3Tuple = sample(s, phase);
        const expected: AutoMovieVector3Tuple = independentBilinearOracle(grid, s, phase);
        for (let k: number = 0; k < 3; ++k)
          assert.ok(nclose(point[k]!, expected[k]!, 1e-12));
        if (fraction === 0.5) firstReads = reads;
        else assert.equal(reads, firstReads);
      }
    }
    assert.ok(reads > 0);

    // Compare the same reader across wrapped and boundary inputs.
    for (const sProbe of [first - 2, first, first + 5.37, analytic.tip, analytic.tip + 3]) {
      for (const pProbe of [-7.5 * Math.PI, -twoPi, -1e-17, -0, 0, 1.234, twoPi, 5.123 * Math.PI]) {
        const actual: AutoMovieVector3Tuple = sample(sProbe, pProbe);
        const expected: AutoMovieVector3Tuple = independentBilinearOracle(grid, sProbe, pProbe);
        for (let k: number = 0; k < 3; ++k) {
          assert.ok(nclose(actual[k]!, expected[k]!, 1e-12));
        }
      }
    }

    function makeBilinearSkin(
      sourceGrid: IHumanNailSkinGrid,
      onCall: () => void,
    ): IAutoMovieHumanNail.ISkin {
      return {
        first: sourceGrid.first,
        tip: sourceGrid.first + sourceGrid.pitch * (sourceGrid.rows - 1),
        point(station: number, phase: number): AutoMovieVector3Tuple {
          onCall();
          return independentBilinearOracle(sourceGrid, station, phase);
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
      makeBilinearSkin(grid, (): void => {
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
      makeBilinearSkin(grid, (): void => {
        ++fastCalls;
      }),
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      SYNTHETIC_SOLVER,
      grid,
    );

    assert.ok(baselineCalls > 10_000);
    assert.strictEqual(
      fastCalls,
      0,
      `expected grid fast path to bypass skin.point completely, got ${fastCalls}`,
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
      const hFast: number = accelerated.bed.heights[k]!;
      assert.strictEqual(Object.is(hFast, -0), false);
      assert.ok(nclose(hFast, baseline.bed.heights[k]!, 1e-5));
    }
    for (let k: number = 0; k < accelerated.strip.heights.length; ++k) {
      assert.strictEqual(Object.is(accelerated.strip.heights[k]!, -0), false);
    }

    // Exact integer grid-to-ring divisibility (360 / 180 = 2) matches baseline tightly.
    const exactPhases: number = 360;
    const exactNet: Float64Array = new Float64Array(rows * exactPhases * 3);
    for (let i: number = 0; i < rows; ++i) {
      const s: number = i === rows - 1 ? analytic.tip : first + pitch * i;
      const rowBase: number = i * exactPhases;
      for (let j: number = 0; j < exactPhases; ++j) {
        const pt: readonly [number, number, number] = analytic.point(
          s,
          (twoPi * j) / exactPhases,
        );
        const off: number = (rowBase + j) * 3;
        exactNet[off] = pt[0];
        exactNet[off + 1] = pt[1];
        exactNet[off + 2] = pt[2];
      }
    }
    const exactGrid: IHumanNailSkinGrid = {
      net: exactNet,
      rows,
      phaseSamples: exactPhases,
      first,
      pitch,
    };
    const exactBase: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.exact.base",
      "nailbed.exact.base",
      frame,
      makeBilinearSkin(exactGrid, (): void => {}),
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      SYNTHETIC_SOLVER,
    );
    const exactFast: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.exact.fast",
      "nailbed.exact.fast",
      frame,
      makeBilinearSkin(exactGrid, (): void => {}),
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      SYNTHETIC_SOLVER,
      exactGrid,
    );
    assert.ok(nclose(exactFast.readings.roll, exactBase.readings.roll, 1e-6));
    assert.ok(nclose(exactFast.readings.pitch, exactBase.readings.pitch, 1e-6));
    assert.equal(exactFast.bed.heights.length, exactBase.bed.heights.length);
    for (let k: number = 0; k < exactBase.bed.heights.length; ++k) {
      assert.ok(nclose(exactFast.bed.heights[k]!, exactBase.bed.heights[k]!, 1e-5));
    }

    // Mismatched or structurally invalid grid descriptors must fall back silently to skin.point bisection.
    const validSkin: IAutoMovieHumanNail.ISkin = makeBilinearSkin(
      grid,
      (): void => {},
    );
    assert.strictEqual(isUsableHumanNailSkinGrid(grid, validSkin), true);
    assert.strictEqual(
      isUsableHumanNailSkinGrid({ ...grid, first: first + 2 }, validSkin),
      false,
    );
    assert.strictEqual(
      isUsableHumanNailSkinGrid({ ...grid, rows: 60.5 }, validSkin),
      false,
    );
    assert.strictEqual(
      isUsableHumanNailSkinGrid({ ...grid, phaseSamples: 143.5 }, validSkin),
      false,
    );
    assert.strictEqual(
      isUsableHumanNailSkinGrid({ ...grid, pitch: 0 }, validSkin),
      false,
    );
    assert.strictEqual(
      isUsableHumanNailSkinGrid({ ...grid, pitch: Infinity }, validSkin),
      false,
    );
    assert.strictEqual(
      isUsableHumanNailSkinGrid(
        { ...grid, net: new Float64Array(grid.net.length - 3) },
        validSkin,
      ),
      false,
    );
    const mismatched: IHumanNailSkinGrid = { ...grid, first: first + 2 };
    const fallback: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.fallback",
      "nailbed.fallback",
      frame,
      makeBilinearSkin(grid, (): void => {}),
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      SYNTHETIC_SOLVER,
      mismatched,
    );
    assert.ok(nclose(fallback.readings.roll, baseline.readings.roll, 1e-12));

    // Non-monotone distal columns (e.g. pitched tip curl where x peaks before tip)
    // must automatically fall back to exact bisection and match grid-free skin.
    const nonMonoNet: Float64Array = new Float64Array(net);
    for (let j: number = 0; j < phaseSamples; ++j) {
      // Perturb the penultimate row slightly beyond the tip along +X so xFirst < xLast
      // still holds while the column is non-monotone near the distal cap.
      const prevOff: number = ((rows - 2) * phaseSamples + j) * 3;
      const lastOff: number = ((rows - 1) * phaseSamples + j) * 3;
      nonMonoNet[prevOff] = nonMonoNet[lastOff]! + 0.35;
    }
    const nonMonoGrid: IHumanNailSkinGrid = {
      net: nonMonoNet,
      rows,
      phaseSamples,
      first,
      pitch,
    };
    const nonMonoBase: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.nonmono.base",
      "nailbed.nonmono.base",
      frame,
      makeBilinearSkin(nonMonoGrid, (): void => {}),
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      SYNTHETIC_SOLVER,
    );
    const nonMonoFast: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.nonmono.fast",
      "nailbed.nonmono.fast",
      frame,
      makeBilinearSkin(nonMonoGrid, (): void => {}),
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      SYNTHETIC_SOLVER,
      nonMonoGrid,
    );
    assert.ok(
      nclose(nonMonoFast.readings.roll, nonMonoBase.readings.roll, 1e-8),
    );
    assert.ok(
      nclose(nonMonoFast.readings.pitch, nonMonoBase.readings.pitch, 1e-8),
    );
    assert.equal(nonMonoFast.bed.heights.length, nonMonoBase.bed.heights.length);
    for (let k: number = 0; k < nonMonoBase.bed.heights.length; ++k) {
      assert.ok(
        nclose(nonMonoFast.bed.heights[k]!, nonMonoBase.bed.heights[k]!, 1e-7),
      );
    }

    // Mixed monotone + non-monotone columns in the same grid must fall back on
    // affected columns while still matching grid-free skin tightly.
    const mixedNet: Float64Array = new Float64Array(net);
    for (let j: number = 0; j < 12; ++j) {
      const prevOff: number = ((rows - 2) * phaseSamples + j) * 3;
      const lastOff: number = ((rows - 1) * phaseSamples + j) * 3;
      mixedNet[prevOff] = mixedNet[lastOff]! + 0.35;
    }
    const mixedGrid: IHumanNailSkinGrid = {
      net: mixedNet,
      rows,
      phaseSamples,
      first,
      pitch,
    };
    const mixedBase: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.mixed.base",
      "nailbed.mixed.base",
      frame,
      makeBilinearSkin(mixedGrid, (): void => {}),
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      SYNTHETIC_SOLVER,
    );
    const mixedFast: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.mixed.fast",
      "nailbed.mixed.fast",
      frame,
      makeBilinearSkin(mixedGrid, (): void => {}),
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      SYNTHETIC_SOLVER,
      mixedGrid,
    );
    assert.ok(nclose(mixedFast.readings.roll, mixedBase.readings.roll, 1e-6));
    assert.ok(nclose(mixedFast.readings.pitch, mixedBase.readings.pitch, 1e-6));
    assert.equal(mixedFast.bed.heights.length, mixedBase.bed.heights.length);
    for (let k: number = 0; k < mixedBase.bed.heights.length; ++k) {
      assert.ok(
        nclose(mixedFast.bed.heights[k]!, mixedBase.bed.heights[k]!, 1e-5),
      );
    }

    // Trailing flat-plateau columns (x[rows - 2] === x[rows - 1]) and interior plateaus
    // must fall back cleanly to stationBisect rather than clamping prematurely to skin.tip.
    const plateauNet: Float64Array = new Float64Array(net);
    for (let j: number = 0; j < phaseSamples; ++j) {
      const prevOff: number = ((rows - 2) * phaseSamples + j) * 3;
      const lastOff: number = ((rows - 1) * phaseSamples + j) * 3;
      plateauNet[prevOff] = plateauNet[lastOff]!;
      const midA: number = (20 * phaseSamples + j) * 3;
      const midB: number = (21 * phaseSamples + j) * 3;
      plateauNet[midB] = plateauNet[midA]!;
    }
    const plateauGrid: IHumanNailSkinGrid = {
      net: plateauNet,
      rows,
      phaseSamples,
      first,
      pitch,
    };
    const plateauBase: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.plateau.base",
      "nailbed.plateau.base",
      frame,
      makeBilinearSkin(plateauGrid, (): void => {}),
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      SYNTHETIC_SOLVER,
    );
    const plateauFast: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.plateau.fast",
      "nailbed.plateau.fast",
      frame,
      makeBilinearSkin(plateauGrid, (): void => {}),
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      SYNTHETIC_SOLVER,
      plateauGrid,
    );
    assert.ok(nclose(plateauFast.readings.roll, plateauBase.readings.roll, 1e-6));
    assert.ok(nclose(plateauFast.readings.pitch, plateauBase.readings.pitch, 1e-6));
    assert.equal(plateauFast.bed.heights.length, plateauBase.bed.heights.length);
    for (let k: number = 0; k < plateauBase.bed.heights.length; ++k) {
      assert.ok(
        nclose(plateauFast.bed.heights[k]!, plateauBase.bed.heights[k]!, 1e-5),
      );
    }

    // Prime non-divisible ringSamples (127 vs 144 grid columns) must agree with
    // the independent bilinear oracle with zero crossing drift, and an exact
    // upright phase-0 hit must agree with the shared grid sampler.
    const primeSolver: IHumanNailSolverParams = {
      ...SYNTHETIC_SOLVER,
      ringSamples: 127,
    };
    const primeBase: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.prime.base",
      "nailbed.prime.base",
      frame,
      makeBilinearSkin(grid, (): void => {}),
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      primeSolver,
    );
    const primeFast: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.prime.fast",
      "nailbed.prime.fast",
      frame,
      makeBilinearSkin(grid, (): void => {}),
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      primeSolver,
      grid,
    );
    assert.ok(nclose(primeFast.readings.roll, primeBase.readings.roll, 1e-6));
    assert.ok(nclose(primeFast.readings.pitch, primeBase.readings.pitch, 1e-6));
    assert.equal(primeFast.bed.heights.length, primeBase.bed.heights.length);
    for (let k: number = 0; k < primeBase.bed.heights.length; ++k) {
      assert.ok(
        nclose(primeFast.bed.heights[k]!, primeBase.bed.heights[k]!, 1e-5),
      );
    }

    const uprightFrame: IAutoMovieHumanNail.IFrame = {
      origin: [0, 0, 0],
      distal: [1, 0, 0],
      dorsal: [0, 1, 0],
    };
    const sharedGridSkin: IAutoMovieHumanNail.ISkin = {
      first: grid.first,
      tip: grid.first + grid.pitch * (grid.rows - 1),
      point: prepareHumanNailSkinGrid(grid),
    };
    const uprightBase: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.upright.base",
      "nailbed.upright.base",
      uprightFrame,
      sharedGridSkin,
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      primeSolver,
    );
    const uprightFast: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.upright.fast",
      "nailbed.upright.fast",
      uprightFrame,
      sharedGridSkin,
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      primeSolver,
      grid,
    );
    assert.ok(nclose(uprightFast.readings.roll, uprightBase.readings.roll, 1e-6));
    assert.ok(nclose(uprightFast.readings.pitch, uprightBase.readings.pitch, 1e-6));
    assert.equal(uprightFast.bed.heights.length, uprightBase.bed.heights.length);
    for (let k: number = 0; k < uprightBase.bed.heights.length; ++k) {
      assert.ok(
        nclose(uprightFast.bed.heights[k]!, uprightBase.bed.heights[k]!, 1e-5),
      );
    }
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
    for (const width of [NaN, Infinity])
      assert.ok(
        throwsError(
          () => buildHumanNail(
            "nail.invalid",
            "bed.invalid",
            frame,
            skin,
            { ...SYNTHETIC_PROPORTIONS, width },
            0.7,
            0.2,
            SYNTHETIC_SOLVER,
          ),
          "proportions",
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

  test("buildHumanDigitNail reuses optional memoized section resolver bit-identically with cache hits", (): void => {
    const shoulder: number = Math.SQRT2 - 1;
    const family: IAutoMovieHumanConicLoft.IFamily = {
      name: "synthetic.ray",
      centres: [
        [0, 0, 0],
        [18, 0, 0],
      ],
      halves: [],
      up: [0, 1, 0],
      layout: humanConicSectionBilateral(0),
      knots: [0, 9, 18],
      values: [
        [6, 6, 6],
        [0, 0, 0],
        [8, 8, 8],
        [-6, -6, -6],
        [shoulder, shoulder, shoulder],
        [shoulder, shoulder, shoulder],
      ],
      tips: [null, { from: 18, tip: 26, rings: 12 }],
    };
    const frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame> = new Map([
      [
        "synthetic.distal",
        {
          origin: [0, 0, 0],
          axes: [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
          ],
        },
      ],
    ]);
    const digitParams: IHumanDigitNailsParams = {
      rows: [
        {
          digit: family.name,
          segment: "synthetic.distal",
          hand: false,
          proportions: SYNTHETIC_PROPORTIONS,
        },
      ],
      chordMm: 0.25,
      rollPriorSpreadRad: 0.2,
      skinSampling: {
        stationStepMm: 0.5,
        phaseSamples: 72,
        beforeJointMm: 0,
      },
      solver: {
        ...SYNTHETIC_SOLVER,
        ringSamples: 72,
      },
    };

    let lofts: number = 0;
    function onLoft(): void {
      ++lofts;
    }
    const canonical: IHumanDigitNailResult = buildHumanDigitNail(
      family,
      frames,
      digitParams,
      undefined,
      onLoft,
    );
    assert.equal(lofts, 0);

    const row: IHumanDigitNailRow = digitParams.rows[0]!;
    const selected: IHumanResolvedDigitNailParams = resolveHumanDigitNailParams(
      family.name,
      {
        ...digitParams,
        rows: [
          { ...row, digit: "other", segment: "unavailable" },
          { ...row, proportions: { ...row.proportions, width: 0.6 } },
        ],
      },
    );
    const changed: IHumanDigitNailResult = buildHumanDigitNail(
      family,
      frames,
      selected,
    );
    // Both transverse extrema of the 16 mm synthetic shaft are on sampled
    // phases. The roundoff budget covers the conic intersection and product.
    assert.ok(nclose(changed.nail.readings.width, 9.6, 128 * Number.EPSILON));
    assert.ok(changed.nail.readings.width < canonical.nail.readings.width);
    assert.equal(selected.rows.length, 1);
    assert.ok(
      throwsError(
        () => buildHumanDigitNail(family, frames, {
          ...digitParams,
          rows: [row, selected.rows[0]],
        }),
        "duplicate rows",
      ),
    );
    for (const stationStepMm of [NaN, Infinity, Number.MIN_VALUE])
      assert.ok(
        throwsError(
          () => buildHumanDigitNail(family, frames, {
            ...digitParams,
            skinSampling: { ...digitParams.skinSampling, stationStepMm },
          }),
          stationStepMm === Number.MIN_VALUE ? "skin grid" : "stationStepMm",
        ),
      );

    // 1. Fresh memoized resolver populates shared section cache and matches canonical bit-identically.
    const resolver: IHumanConicLoftResolver = humanConicLoftResolver(family);
    const firstWithResolver: IHumanDigitNailResult = buildHumanDigitNail(
      family,
      frames,
      digitParams,
      resolver,
    );
    assert.ok(resolver.reads > 0);
    assert.strictEqual(
      firstWithResolver.nail.readings.roll,
      canonical.nail.readings.roll,
    );
    assert.strictEqual(
      firstWithResolver.nail.readings.pitch,
      canonical.nail.readings.pitch,
    );
    assert.deepStrictEqual(
      firstWithResolver.nail.bed.heights,
      canonical.nail.bed.heights,
    );
    assert.deepStrictEqual(
      firstWithResolver.nail.strip.heights,
      canonical.nail.strip.heights,
    );
    assert.deepStrictEqual(
      firstWithResolver.nail.plate.values,
      canonical.nail.plate.values,
    );

    // 2. Reusing the populated resolver hits every previously resolved station with zero drift.
    const readsAfterFirst: number = resolver.reads;
    const hitsAfterFirst: number = resolver.hits;
    const secondWithResolver: IHumanDigitNailResult = buildHumanDigitNail(
      family,
      frames,
      digitParams,
      resolver,
    );
    assert.ok(resolver.reads > readsAfterFirst);
    assert.strictEqual(
      resolver.hits - hitsAfterFirst,
      resolver.reads - readsAfterFirst,
    );
    assert.strictEqual(
      secondWithResolver.nail.readings.roll,
      canonical.nail.readings.roll,
    );
    assert.deepStrictEqual(
      secondWithResolver.nail.bed.heights,
      canonical.nail.bed.heights,
    );

    // 3. Both `sampleSplineLoftGrid` and direct `sampleViewPartGrid` (bypassing
    //    `AutoMovieCoreViewLoft.create`) match `AutoMovieCoreLoftPoint.sampler`
    //    to machine precision across all rows and phases including the distal cap.
    const stations: number[] = Array.from(
      { length: 19 },
      (_: unknown, i: number): number => i,
    );
    const part = humanConicLoftPart(family, stations, resolver);
    const loft: IAutoMovieViewLoft.IResult = humanConicLoftCreate(
      family,
      stations,
      resolver,
    );
    assert.ok(loft.chain !== null);
    const gridRows: number = 33;
    const gridPhases: number = 72;
    const gridPitch: number = 26 / (gridRows - 1);
    const directPartNet: Float64Array | null = sampleViewPartGrid(
      part,
      0,
      26,
      gridRows,
      gridPitch,
      gridPhases,
      true,
    );
    assert.ok(directPartNet !== null);
    assert.strictEqual(
      sampleViewPartGrid(
        { ...part, reliefs: [canonical.nail.bed] },
        0,
        26,
        gridRows,
        gridPitch,
        gridPhases,
        true,
      ),
      null,
    );
    const batchedNet: Float64Array = sampleSplineLoftGrid(
      loft.chain,
      0,
      26,
      gridRows,
      gridPitch,
      gridPhases,
    );
    const twoPi: number = 2 * Math.PI;
    for (let i: number = 0; i < gridRows; ++i) {
      const s: number = i === gridRows - 1 ? 26 : gridPitch * i;
      const at: (phase: number) => AutoMovieVector3Tuple =
        humanCalibratedSection(AutoMovieCoreLoftPoint.sampler(loft.chain, s));
      for (let j: number = 0; j < gridPhases; ++j) {
        const ref: AutoMovieVector3Tuple = at((twoPi * j) / gridPhases);
        const off: number = (i * gridPhases + j) * 3;
        assert.ok(nclose(batchedNet[off]!, ref[0], 1e-12));
        assert.ok(nclose(batchedNet[off + 1]!, ref[1], 1e-12));
        assert.ok(nclose(batchedNet[off + 2]!, ref[2], 1e-12));
        assert.ok(nclose(directPartNet[off]!, ref[0], 1e-12));
        assert.ok(nclose(directPartNet[off + 1]!, ref[1], 1e-12));
        assert.ok(nclose(directPartNet[off + 2]!, ref[2], 1e-12));
      }
    }

    // 3. Bedded family preserves the exact resolver inputs (knots, values, layout, curvatureMatch)
    // by reference equality so downstream leaf construction can safely share the same resolver.
    const beddedFamily: IAutoMovieHumanConicLoft.IFamily = applyHumanNailBed(
      family,
      firstWithResolver.nail,
      false,
    );
    assert.strictEqual(beddedFamily.knots, family.knots);
    assert.strictEqual(beddedFamily.values, family.values);
    assert.strictEqual(beddedFamily.layout, family.layout);
    assert.strictEqual(beddedFamily.curvatureMatch, family.curvatureMatch);
    buildHumanDigitNail(beddedFamily, frames, digitParams, resolver, onLoft);
    assert.equal(lofts, 1);

    // 4. An unrelated second digit resolver is isolated from the first resolver's counters.
    const unrelatedResolver: IHumanConicLoftResolver =
      humanConicLoftResolver(family);
    const firstReadsBeforeUnrelated: number = resolver.reads;
    const firstHitsBeforeUnrelated: number = resolver.hits;
    buildHumanDigitNail(family, frames, digitParams, unrelatedResolver);
    assert.strictEqual(resolver.reads, firstReadsBeforeUnrelated);
    assert.strictEqual(resolver.hits, firstHitsBeforeUnrelated);
    assert.ok(unrelatedResolver.reads > 0);
  });

  test("buildHumanNail work-count guard: monotone grids project each column at most once (O(rows) prep + O(log rows) lookup) and fixed non-monotone analytic fallback stays bounded against analytic oracle", (): void => {
    const shaft: number = 14;
    const cap: number = 6;
    const a: number = 8;
    const b: number = 6;
    const frame: IAutoMovieHumanNail.IFrame = {
      origin: [0, 0, 0],
      distal: [1, 0, 0],
      dorsal: [0, 1, 0],
    };
    const analyticSkin: IAutoMovieHumanNail.ISkin = syntheticDigitSkin(
      shaft,
      cap,
      a,
      b,
    );
    const first: number = analyticSkin.first;
    const tip: number = analyticSkin.tip;
    const phaseSamples: number = 36;

    // Fixed physical non-monotone fold over [tip - 6, tip] independent of grid row density:
    // spans 6 mm so both rows=16 (pitch 2 mm) and rows=32 (pitch ~0.97 mm) resolve the
    // physical bulge where x(s) decreases toward tip and trigger stationBisect fallback.
    const fixedNonMonoSkin: IAutoMovieHumanNail.ISkin = {
      first,
      tip,
      point: (s: number, phi: number): AutoMovieVector3Tuple => {
        const base: readonly [number, number, number] = analyticSkin.point(
          s,
          phi,
        );
        if (s <= tip - 6) return [base[0], base[1], base[2]];
        const u: number = Math.min(1, Math.max(0, (s - (tip - 6)) / 6));
        return [base[0] + 2.5 * Math.sin(Math.PI * u), base[1], base[2]];
      },
    };

    const buildCountedGrid = (
      source: IAutoMovieHumanNail.ISkin,
      rows: number,
    ): {
      readonly grid: IHumanNailSkinGrid;
      readonly getNetReads: () => number;
      readonly getGridChecks: () => number;
    } => {
      const pitch: number = (tip - first) / (rows - 1);
      const rawNet: Float64Array = new Float64Array(rows * phaseSamples * 3);
      for (let i: number = 0; i < rows; ++i) {
        const s: number = i === rows - 1 ? tip : first + pitch * i;
        for (let j: number = 0; j < phaseSamples; ++j) {
          const phi: number = (2 * Math.PI * j) / phaseSamples;
          const pt: readonly [number, number, number] = source.point(s, phi);
          const off: number = (i * phaseSamples + j) * 3;
          rawNet[off] = pt[0];
          rawNet[off + 1] = pt[1];
          rawNet[off + 2] = pt[2];
        }
      }
      let netReads: number = 0;
      let gridChecks: number = 0;
      const countedNet: Float64Array = new Proxy(rawNet, {
        get(target: Float64Array, prop: string | symbol): unknown {
          if (prop === "length") ++gridChecks;
          if (typeof prop === "string" && /^\d+$/u.test(prop)) netReads += 1;
          return Reflect.get(target, prop);
        },
      });
      return {
        grid: { net: countedNet, rows, phaseSamples, first, pitch },
        getNetReads: (): number => netReads,
        getGridChecks: (): number => gridChecks,
      };
    };

    const runWithGrid = (
      source: IAutoMovieHumanNail.ISkin,
      rows: number,
    ): {
      readonly nail: IAutoMovieHumanNail.INail;
      readonly skinPointCalls: number;
      readonly netReads: number;
    } => {
      const { grid, getNetReads, getGridChecks } = buildCountedGrid(source, rows);
      const point: ReturnType<typeof prepareHumanNailSkinGrid> =
        prepareHumanNailSkinGrid(grid);
      let skinPointCalls: number = 0;
      const countedSkin: IAutoMovieHumanNail.ISkin = {
        first: grid.first,
        tip,
        point: (s: number, phi: number): AutoMovieVector3Tuple => {
          skinPointCalls += 1;
          return point(s, phi);
        },
      };
      const nail: IAutoMovieHumanNail.INail = buildHumanNail(
        "nail.wc",
        "nailbed.wc",
        frame,
        countedSkin,
        SYNTHETIC_PROPORTIONS,
        0.7,
        0.4,
        SYNTHETIC_SOLVER,
        grid,
      );
      // Roll and pitch change the projection, never the grid dimensions.
      if (skinPointCalls === 0) assert.equal(getGridChecks(), 1);
      return { nail, skinPointCalls, netReads: getNetReads() };
    };

    // Monotone grids (rows=16 and rows=32):
    // - Zero fallback skin.point calls.
    // - buildHumanNail reuses `first` on Broyden pass 0 and `rolled` for `read`
    //   when pitch is 0, so distinct projected frames = passes + (pitch === 0 ? 1 : 2).
    // - Within every distinct frame, each touched column of grid.net is projected
    //   at most once (O(rows) prep: netReads / distinctReaders <= 3 * rows * phaseSamples),
    //   with exact 2:1 scaling per reader when rows doubles. Blind spot: internal
    //   binary-search comparisons on cached colX (O(log rows) per query) are not
    //   observed through grid.net.
    // - Observed roll/pitch agree with the independent symmetric-cylinder expectation.
    const mono16 = runWithGrid(analyticSkin, 16);
    const mono32 = runWithGrid(analyticSkin, 32);
    const readers16: number =
      mono16.nail.readings.passes + (mono16.nail.readings.pitch === 0 ? 1 : 2);
    const readers32: number =
      mono32.nail.readings.passes + (mono32.nail.readings.pitch === 0 ? 1 : 2);
    assert.strictEqual(mono16.skinPointCalls, 0);
    assert.strictEqual(mono32.skinPointCalls, 0);
    assert.ok(readers16 <= 3 && readers32 <= 3);
    assert.ok(mono16.netReads > 0);
    assert.ok(mono16.netReads <= readers16 * 3 * 16 * phaseSamples);
    assert.ok(mono32.netReads <= readers32 * 3 * 32 * phaseSamples);
    assert.strictEqual(
      mono32.netReads * readers16,
      2 * mono16.netReads * readers32,
    );
    assert.ok(Math.abs(mono16.nail.readings.roll) < 1e-3);
    assert.ok(Math.abs(mono32.nail.readings.roll) < 1e-3);
    assert.ok(Math.abs(mono16.nail.readings.pitch) < 0.05);
    assert.ok(Math.abs(mono32.nail.readings.pitch) < 0.05);

    // Fixed analytic non-monotone skin across rows=16 and rows=32:
    // Both grids must fall back to stationBisect on the fixed physical fold,
    // agree with the grid-free analytic non-monotone oracle, and keep fallback
    // skin.point calls within a tight row-independent bisection budget (each
    // fallback call runs at most 24 bisection steps + endpoint/projection reads).
    const oracleNonMono: IAutoMovieHumanNail.INail = buildHumanNail(
      "nail.nonmono.oracle",
      "nailbed.nonmono.oracle",
      frame,
      fixedNonMonoSkin,
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      SYNTHETIC_SOLVER,
    );
    const nonMono16 = runWithGrid(fixedNonMonoSkin, 16);
    const nonMono32 = runWithGrid(fixedNonMonoSkin, 32);
    assert.ok(
      nclose(nonMono16.nail.readings.roll, oracleNonMono.readings.roll, 0.05),
    );
    assert.ok(
      nclose(nonMono32.nail.readings.roll, oracleNonMono.readings.roll, 0.02),
    );
    assert.ok(
      nclose(nonMono16.nail.readings.pitch, oracleNonMono.readings.pitch, 0.05),
    );
    assert.ok(
      nclose(nonMono32.nail.readings.pitch, oracleNonMono.readings.pitch, 0.02),
    );
    assert.ok(nonMono16.skinPointCalls > 0);
    assert.ok(nonMono32.skinPointCalls > 0);
    // Counted baseline on grid-free oracle bounds non-monotone fallback work
    // tightly (fallback must not exceed grid-free bisection work).
    let oracleCalls: number = 0;
    buildHumanNail(
      "nail.nonmono.counted",
      "nailbed.nonmono.counted",
      frame,
      {
        first,
        tip,
        point: (
          s: number,
          phi: number,
        ): readonly [number, number, number] => {
          oracleCalls += 1;
          return fixedNonMonoSkin.point(s, phi);
        },
      },
      SYNTHETIC_PROPORTIONS,
      0.7,
      0.4,
      SYNTHETIC_SOLVER,
    );
    assert.ok(nonMono16.skinPointCalls <= oracleCalls);
    assert.ok(nonMono32.skinPointCalls <= oracleCalls);
    assert.ok(
      Math.abs(nonMono32.skinPointCalls - nonMono16.skinPointCalls) <=
        Math.ceil(oracleCalls * 0.1),
      `Non-monotone fallback calls drifted across row densities: rows=16 (${nonMono16.skinPointCalls}), rows=32 (${nonMono32.skinPointCalls}), oracle (${oracleCalls})`,
    );
  });
});
