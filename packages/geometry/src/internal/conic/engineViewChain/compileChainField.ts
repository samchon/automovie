import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type * as AutoMovieGeometryConicOperations from "../../../operations/AutoMovieGeometryConicOperations";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import type { ChainScalarJet1 } from "./ChainScalarJet1";
import type { IChainFieldInput1 } from "./IChainFieldInput1";
import { atan2Binary64 } from "../../binary64/binary64Operations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
type ICompiledChainSection = AutoMovieGeometryConicOperations.ICompiledChainSection;

const TWO_PI: number = 2 * Math.PI;

/**
 * Validate and compile a jet-valued chain input directly into a packed
 * {@link ICompiledChainSection} without constructing intermediate `primal`,
 * `IArc` or `IJoin` entries.
 *
 * Preserves the exact premise validation order, fault strings, curvature
 * sidedness, and IEEE-754 arithmetic of `of` + `compileChainSection`.
 */
export function compileChainField(
  input: IChainFieldInput1,
  order: 0 | 1 | 2 = 0,
): IAutoMovieResult<ICompiledChainSection, IAutoMovieGeometryError, null> {
  const K: number = input.points.length;
  if (K < 3 || input.tangents.length !== K || input.shoulders.length !== K) {
    return refuseGeometry(
      "surface",
      `a chain needs at least 3 points with one tangent and shoulder each (${K}, ${input.tangents.length}, ${input.shoulders.length})`,
    );
  }
  for (let j: number = 0; j < K; ++j) {
    const pt: readonly [ChainScalarJet1, ChainScalarJet1] = input.points[j]!;
    if (pt[0][0] === 0 && pt[1][0] === 0) {
      return refuseGeometry("surface", `point ${j} stands on the path point`);
    }
    const tg: readonly [ChainScalarJet1, ChainScalarJet1] = input.tangents[j]!;
    if (tg[0][0] === 0 && tg[1][0] === 0) {
      return refuseGeometry("surface", `point ${j}: its tangent is zero`);
    }
    const sh: number = input.shoulders[j]![0];
    if (sh <= 0 || sh >= 1) {
      return refuseGeometry(
        "surface",
        `arc ${j}: shoulder ${sh} outside (0, 1)`,
      );
    }
  }

  // A closed chain shares each end with the next arc's start. Store
  // the start phases after the primal rows and station derivatives.
  const arcs: Float64Array = new Float64Array(K * (9 + 5 * order));
  const spanStart: Float64Array = arcs.subarray(-K);
  const firstPt: readonly [ChainScalarJet1, ChainScalarJet1] = input.points[0]!;
  const firstPhase: number = atan2Binary64(firstPt[1][0], firstPt[0][0]);
  spanStart[0] = firstPhase;
  for (let j: number = 1; j < K; ++j) {
    const pt: readonly [ChainScalarJet1, ChainScalarJet1] = input.points[j]!;
    let phi: number = atan2Binary64(pt[1][0], pt[0][0]);
    const prev: number = spanStart[j - 1]!;
    while (phi <= prev) phi += TWO_PI;
    spanStart[j] = phi;
  }
  if (spanStart[K - 1]! - firstPhase >= TWO_PI) {
    return refuseGeometry(
      "surface",
      "the points' phases do not advance within one turn",
    );
  }

  for (let j: number = 0; j < K; ++j) {
    const k: number = j + 1 === K ? 0 : j + 1;
    const P0: readonly [ChainScalarJet1, ChainScalarJet1] = input.points[j]!;
    const P2: readonly [ChainScalarJet1, ChainScalarJet1] = input.points[k]!;
    const T0: readonly [ChainScalarJet1, ChainScalarJet1] = input.tangents[j]!;
    const T2: readonly [ChainScalarJet1, ChainScalarJet1] = input.tangents[k]!;

    const p0x: number = P0[0][0];
    const p0y: number = P0[1][0];
    const p2x: number = P2[0][0];
    const p2y: number = P2[1][0];
    const t0x: number = T0[0][0];
    const t0y: number = T0[1][0];
    const t2x: number = T2[0][0];
    const t2y: number = T2[1][0];

    const den: number = t0x * t2y - t0y * t2x;
    if (den === 0) {
      return refuseGeometry(
        "surface",
        `arc ${j}: its end tangents are parallel`,
      );
    }
    const dx: number = p2x - p0x;
    const dy: number = p2y - p0y;
    const a: number = (dx * t2y - dy * t2x) / den;
    const b: number = (t0x * dy - t0y * dx) / den;
    if (a <= 0 || b <= 0) {
      return refuseGeometry(
        "surface",
        `arc ${j}: the tangent lines meet ${a > 0 ? "behind the end" : "behind the start"} (a ${a.toExponential(3)}, b ${b.toExponential(3)}), so no positive-weight arc joins them`,
      );
    }
    const axVal: number = p0x + a * t0x;
    const ayVal: number = p0y + a * t0y;
    const shoulder: ChainScalarJet1 = input.shoulders[j]!;
    const sh: number = shoulder[0];
    const complement: number = 1 - sh;
    const w: number = sh / complement;

    const c0: number = p0x * ayVal - p0y * axVal;
    const c1: number = p0x * p2y - p0y * p2x;
    const c2: number = axVal * p2y - ayVal * p2x;
    const qa: number = w * c0 - c1 + w * c2;
    const qb: number = c1 - 2 * w * c0;
    const vertex: number | null = qa > 0 ? -qb / (2 * qa) : null;
    const least: number = Math.min(
      w * c0,
      w * c2,
      vertex !== null && vertex > 0 && vertex < 1
        ? w * c0 + qb * vertex + qa * vertex * vertex
        : Infinity,
    );
    if (least <= 0) {
      return refuseGeometry(
        "surface",
        `arc ${j}: its phase does not advance over the whole arc (N x N' reaches ${least.toExponential(3)}); the section is not star-shaped about the path point there`,
      );
    }

    const base: number = j << 3;
    arcs[base] = k === 0 ? firstPhase + TWO_PI : spanStart[k]!;
    arcs[base + 1] = p0x;
    arcs[base + 2] = p0y;
    arcs[base + 3] = axVal;
    arcs[base + 4] = ayVal;
    arcs[base + 5] = p2x;
    arcs[base + 6] = p2y;
    arcs[base + 7] = w;
    if (order !== 0) {
      // Differentiate the tangent intersection while its determinant and
      // line parameter are live. Keep the original quotient operation order.
      const dx1: number = P2[0][1] - P0[0][1];
      const dy1: number = P2[1][1] - P0[1][1];
      const num1: number =
        dx1 * t2y + dx * T2[1][1] - (dy1 * t2x + dy * T2[0][1]);
      const den1: number =
        T0[0][1] * t2y + t0x * T2[1][1] - (T0[1][1] * t2x + t0y * T2[0][1]);
      const a1: number = (num1 - a * den1) / den;
      const offset: number = K * 8 + j * 5;
      arcs[offset] = P0[0][1];
      arcs[offset + 1] = P0[1][1];
      arcs[offset + 2] = P0[0][1] + (a1 * t0x + a * T0[0][1]);
      arcs[offset + 3] = P0[1][1] + (a1 * t0y + a * T0[1][1]);
      const w1: number = (shoulder[1] - w * (0 - shoulder[1])) / complement;
      arcs[offset + 4] = w1;
      if (order === 2) {
        // The second-order reader admits only finite station-only jets here.
        // Preserve the product and quotient order of the full jet algebra.
        const dx3: number = P2[0][3]! - P0[0][3]!;
        const dy3: number = P2[1][3]! - P0[1][3]!;
        const num3: number =
          dx3 * t2y + 2 * dx1 * T2[1][1] + dx * T2[1][3]! -
          (dy3 * t2x + 2 * dy1 * T2[0][1] + dy * T2[0][3]!);
        const den3: number =
          T0[0][3]! * t2y + 2 * T0[0][1] * T2[1][1] + t0x * T2[1][3]! -
          (T0[1][3]! * t2x + 2 * T0[1][1] * T2[0][1] + t0y * T2[0][3]!);
        const a3: number = (num3 - 2 * a1 * den1 - a * den3) / den;
        const second: number = offset + K * 5;
        arcs[second] = P0[0][3]!;
        arcs[second + 1] = P0[1][3]!;
        arcs[second +
          2] =
          P0[0][3]! + (a3 * t0x +
          2 * a1 * T0[0][1] +
          a * T0[0][3]!);
        arcs[second +
          3] =
          P0[1][3]! + (a3 * t0y +
          2 * a1 * T0[1][1] +
          a * T0[1][3]!);
        arcs[second + 4] =
          (shoulder[3]! - 2 * w1 * (0 - shoulder[1]) - w * (0 - shoulder[3]!)) /
          complement;
      }
    }
  }

  return {
    success: true,
    value: {
      count: K,
      first: firstPhase,
      spanStart,
      arcs,
      sidedJoin: undefined,
    },
  };
}
