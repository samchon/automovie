import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import type { ICompiledChainSection } from "./ICompiledChainSection";
import { chainEndpointCurvature } from "./chainEndpointCurvature";
import { cross } from "./cross";
import { atan2Binary64 } from "../../binary64/binary64Operations";

/** Prepare a chain's arcs, or return its fault naming the arc and premise. */
export function of(
  input: IAutoMovieViewChain.IInput,
): IAutoMovieViewChain.ISection;
/** Pack a private station directly for phase reads without materializing joins. */
export function of(
  input: IAutoMovieViewChain.IInput,
  packed: true,
): PackedResult;
export function of(
  input: IAutoMovieViewChain.IInput,
  packed: boolean = false,
): IAutoMovieViewChain.ISection | PackedResult {
  const K: number = input.points.length;
  function fail(fault: string): IAutoMovieViewChain.ISection | PackedResult {
    if (packed) return refuseGeometry("surface", fault);
    return {
      input,
      arcs: [],
      joins: [],
      fault,
    };
  }
  if (K < 3 || input.tangents.length !== K || input.shoulders.length !== K)
    return fail(
      `a chain needs at least 3 points with one tangent and shoulder each (${K}, ${input.tangents.length}, ${input.shoulders.length})`,
    );
  for (let j: number = 0; j < K; ++j) {
    const pt: AutoMovieVector2Tuple = input.points[j]!;
    if (!Number.isFinite(pt[0]) || !Number.isFinite(pt[1]))
      return fail(`point ${j} is not finite`);
    if (pt[0] === 0 && pt[1] === 0)
      return fail(`point ${j} stands on the path point`);
    const tg: AutoMovieVector2Tuple = input.tangents[j]!;
    if (!Number.isFinite(tg[0]) || !Number.isFinite(tg[1]))
      return fail(`point ${j}: its tangent is not finite`);
    if (tg[0] === 0 && tg[1] === 0)
      return fail(`point ${j}: its tangent is zero`);
    if (
      !Number.isFinite(input.shoulders[j]!) ||
      input.shoulders[j]! <= 0 ||
      input.shoulders[j]! >= 1
    )
      return fail(`arc ${j}: shoulder ${input.shoulders[j]} outside (0, 1)`);
  }

  // Phases unwrapped from the first point; each must advance and the whole stay within one turn.
  const data: Float64Array | undefined = packed
    ? new Float64Array(9 * K)
    : undefined;
  const phases: Float64Array = data === undefined
    ? new Float64Array(K)
    : data.subarray(-K);
  phases[0] = atan2Binary64(input.points[0]![1], input.points[0]![0]);
  for (let j: number = 1; j < K; ++j) {
    let phi: number = atan2Binary64(input.points[j]![1], input.points[j]![0]);
    while (phi <= phases[j - 1]!) phi += 2 * Math.PI;
    phases[j] = phi;
  }
  if (phases[K - 1]! - phases[0]! >= 2 * Math.PI)
    return fail("the points' phases do not advance within one turn");
  const arcs: IAutoMovieViewChain.IArc[] = [];
  for (let j: number = 0; j < K; ++j) {
    const k: number = (j + 1) % K;
    const P0: AutoMovieVector2Tuple = input.points[j]!;
    const P2: AutoMovieVector2Tuple = input.points[k]!;
    const T0: AutoMovieVector2Tuple = input.tangents[j]!;
    const T2: AutoMovieVector2Tuple = input.tangents[k]!;

    // The tangent lines' meeting: P0 + a T0 = P2 - b T2.
    const den: number = cross(T0, T2);
    if (den === 0) return fail(`arc ${j}: its end tangents are parallel`);
    const dx: number = P2[0] - P0[0];
    const dy: number = P2[1] - P0[1];
    const a: number = (dx * T2[1] - dy * T2[0]) / den;
    const b: number = (T0[0] * dy - T0[1] * dx) / den;
    if (a <= 0 || b <= 0)
      return fail(
        `arc ${j}: the tangent lines meet ${a > 0 ? "behind the end" : "behind the start"} (a ${a.toExponential(3)}, b ${b.toExponential(3)}), so no positive-weight arc joins them`,
      );
    const axVal: number = P0[0] + a * T0[0];
    const ayVal: number = P0[1] + a * T0[1];
    const w: number = input.shoulders[j]! / (1 - input.shoulders[j]!);

    // Exact phase advance: f(t) = w c0 (1-t)^2 + c1 t (1-t) + w c2 t^2 > 0 on [0, 1].
    const c0: number = P0[0] * ayVal - P0[1] * axVal;
    const c1: number = cross(P0, P2);
    const c2: number = axVal * P2[1] - ayVal * P2[0];
    const qa: number = w * c0 - c1 + w * c2;
    const qb: number = c1 - 2 * w * c0;
    // Only an upward quadratic has an interior minimum; Infinity leaves the
    // ends to decide.
    const vertex: number | null = qa > 0 ? -qb / (2 * qa) : null;
    const least: number = Math.min(
      w * c0,
      w * c2,
      vertex !== null && vertex > 0 && vertex < 1
        ? w * c0 + qb * vertex + qa * vertex * vertex
        : Infinity,
    );
    if (least <= 0)
      return fail(
        `arc ${j}: its phase does not advance over the whole arc (N x N' reaches ${least.toExponential(3)}); the section is not star-shaped about the path point there`,
      );

    const end: number = k === 0 ? phases[0]! + 2 * Math.PI : phases[k]!;
    if (data !== undefined) {
      const base: number = 8 * j;
      data[base] = end;
      data[base + 1] = P0[0];
      data[base + 2] = P0[1];
      data[base + 3] = axVal;
      data[base + 4] = ayVal;
      data[base + 5] = P2[0];
      data[base + 6] = P2[1];
      data[base + 7] = w;
      continue;
    }
    // Signed end curvatures of the rational quadratic with weights 1, w, 1.
    const e0x: number = axVal - P0[0];
    const e0y: number = ayVal - P0[1];
    const e1x: number = P2[0] - axVal;
    const e1y: number = P2[1] - ayVal;
    const turn: number = e0x * e1y - e0y * e1x;
    const twoWW: number = 2 * w * w;
    arcs.push({
      start: P0,
      control: [axVal, ayVal],
      end: P2,
      weight: w,
      span: [phases[j]!, end],
      curvature: [
        chainEndpointCurvature(turn, twoWW, e0x, e0y),
        chainEndpointCurvature(turn, twoWW, e1x, e1y),
      ],
    });
  }
  if (data !== undefined)
    return {
      success: true,
      value: {
        count: K,
        first: phases[0]!,
        spanStart: phases,
        arcs: data,
        sidedJoin: undefined,
      },
    };
  const joins: IAutoMovieViewChain.IJoin[] = new Array<IAutoMovieViewChain.IJoin>(
    K,
  );
  for (let j: number = 0; j < K; ++j) {
    joins[j] = {
      phase: phases[j]!,
      before: arcs[(j + K - 1) % K]!.curvature[1],
      after: arcs[j]!.curvature[0],
    };
  }
  return {
    input,
    arcs,
    joins,
    fault: null,
  };
}

type PackedResult = IAutoMovieResult<ICompiledChainSection, IAutoMovieGeometryError, null>;
