import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import type { ChainScalarJet1 } from "./ChainScalarJet1";
import type { IChainFieldInput1 } from "./IChainFieldInput1";
import type { ICompiledChainSection } from "./ICompiledChainSection";

const TWO_PI: number = 2 * Math.PI;

/**
 * Validate and compile a jet-valued chain input directly into a packed
 * {@link ICompiledChainSection} without constructing intermediate `primal`,
 * `IArc`, `IJoin`, or `WeakMap` entries.
 *
 * Preserves the exact premise validation order, fault strings, curvature
 * sidedness, and IEEE-754 arithmetic of `of` + `compileChainSection`.
 */
export function compileChainField(
  input: IChainFieldInput1,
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
    if (Math.hypot(pt[0][0], pt[1][0]) <= 0) {
      return refuseGeometry("surface", `point ${j} stands on the path point`);
    }
    const tg: readonly [ChainScalarJet1, ChainScalarJet1] = input.tangents[j]!;
    if (Math.hypot(tg[0][0], tg[1][0]) <= 0) {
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

  const spanStart: Float64Array = new Float64Array(K);
  const firstPt: readonly [ChainScalarJet1, ChainScalarJet1] = input.points[0]!;
  const firstPhase: number = Math.atan2(firstPt[1][0], firstPt[0][0]);
  spanStart[0] = firstPhase;
  for (let j: number = 1; j < K; ++j) {
    const pt: readonly [ChainScalarJet1, ChainScalarJet1] = input.points[j]!;
    let phi: number = Math.atan2(pt[1][0], pt[0][0]);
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

  const arcs: Float64Array = new Float64Array(K << 3);
  const sidedJoin: Uint8Array = new Uint8Array(K);
  let firstCurvStart: number = 0;
  let prevCurvEnd: number = 0;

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
    const sh: number = input.shoulders[j]![0];
    const w: number = sh / (1 - sh);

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

    const e0x: number = axVal - p0x;
    const e0y: number = ayVal - p0y;
    const e1x: number = p2x - axVal;
    const e1y: number = p2y - ayVal;
    const turn: number = e0x * e1y - e0y * e1x;
    const twoWW: number = 2 * w * w;
    const curvStart: number =
      turn / (twoWW * powBinary64(Math.hypot(e0x, e0y), 3));
    const curvEnd: number =
      turn / (twoWW * powBinary64(Math.hypot(e1x, e1y), 3));
    if (j === 0) {
      firstCurvStart = curvStart;
    } else {
      sidedJoin[j] = prevCurvEnd !== curvStart ? 1 : 0;
    }
    prevCurvEnd = curvEnd;

    const base: number = j << 3;
    arcs[base] = k === 0 ? firstPhase + TWO_PI : spanStart[k]!;
    arcs[base + 1] = p0x;
    arcs[base + 2] = p0y;
    arcs[base + 3] = axVal;
    arcs[base + 4] = ayVal;
    arcs[base + 5] = p2x;
    arcs[base + 6] = p2y;
    arcs[base + 7] = w;
  }
  sidedJoin[0] = prevCurvEnd !== firstCurvStart ? 1 : 0;

  return {
    success: true,
    value: {
      count: K,
      first: firstPhase,
      spanStart,
      arcs,
      sidedJoin,
    },
  };
}
