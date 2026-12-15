import type {
  AutoMovieVector2Tuple,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";
import { COMPILED_CHAIN_SECTIONS } from "./COMPILED_CHAIN_SECTIONS";
import type { ICompiledChainSection } from "./ICompiledChainSection";
import { cross } from "./cross";

/** Prepare a chain's arcs, or return its fault naming the arc and premise. */
export function of(
  input: IAutoMovieViewChain.IInput,
): IAutoMovieViewChain.ISection {
  const K: number = input.points.length;
  function fail(fault: string): IAutoMovieViewChain.ISection {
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
    if (Math.hypot(...input.points[j]!) <= 0)
      return fail(`point ${j} stands on the path point`);
    if (Math.hypot(...input.tangents[j]!) <= 0)
      return fail(`point ${j}: its tangent is zero`);
    if (input.shoulders[j]! <= 0 || input.shoulders[j]! >= 1)
      return fail(`arc ${j}: shoulder ${input.shoulders[j]} outside (0, 1)`);
  }

  // Phases unwrapped from the first point; each must advance and the whole stay within one turn.
  const phases: number[] = [
    Math.atan2(input.points[0]![1], input.points[0]![0]),
  ];
  for (let j: number = 1; j < K; ++j) {
    let phi: number = Math.atan2(input.points[j]![1], input.points[j]![0]);
    while (phi <= phases[j - 1]!) phi += 2 * Math.PI;
    phases.push(phi);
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
    const d: AutoMovieVector2Tuple = [P2[0] - P0[0], P2[1] - P0[1]];
    const a: number = cross(d, T2) / den;
    const b: number = cross(T0, d) / den;
    if (a <= 0 || b <= 0)
      return fail(
        `arc ${j}: the tangent lines meet ${a > 0 ? "behind the end" : "behind the start"} (a ${a.toExponential(3)}, b ${b.toExponential(3)}), so no positive-weight arc joins them`,
      );
    const A: AutoMovieVector2Tuple = [P0[0] + a * T0[0], P0[1] + a * T0[1]];
    const w: number = input.shoulders[j]! / (1 - input.shoulders[j]!);

    // Exact phase advance: f(t) = w c0 (1-t)^2 + c1 t (1-t) + w c2 t^2 > 0 on [0, 1].
    const c0: number = cross(P0, A);
    const c1: number = cross(P0, P2);
    const c2: number = cross(A, P2);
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

    // Signed end curvatures of the rational quadratic with weights 1, w, 1.
    const e0: AutoMovieVector2Tuple = [A[0] - P0[0], A[1] - P0[1]];
    const e1: AutoMovieVector2Tuple = [P2[0] - A[0], P2[1] - A[1]];
    const turn: number = cross(e0, e1);
    const end: number = k === 0 ? phases[0]! + 2 * Math.PI : phases[k]!;
    arcs.push({
      start: P0,
      control: A,
      end: P2,
      weight: w,
      span: [phases[j]!, end],
      curvature: [
        turn / (2 * w * w * powBinary64(Math.hypot(...e0), 3)),
        turn / (2 * w * w * powBinary64(Math.hypot(...e1), 3)),
      ],
    });
  }
  const spanStart: Float64Array = new Float64Array(K);
  const spanEnd: Float64Array = new Float64Array(K);
  const p0x: Float64Array = new Float64Array(K);
  const p0y: Float64Array = new Float64Array(K);
  const ax: Float64Array = new Float64Array(K);
  const ay: Float64Array = new Float64Array(K);
  const p2x: Float64Array = new Float64Array(K);
  const p2y: Float64Array = new Float64Array(K);
  const weight: Float64Array = new Float64Array(K);
  const sidedJoin: Uint8Array = new Uint8Array(K);
  const joins: IAutoMovieViewChain.IJoin[] = arcs.map(
    (
      arc: IAutoMovieViewChain.IArc,
      j: number,
    ): IAutoMovieViewChain.IJoin => {
      const before: number = arcs[(j + K - 1) % K]!.curvature[1];
      const after: number = arc.curvature[0];
      spanStart[j] = arc.span[0];
      spanEnd[j] = arc.span[1];
      p0x[j] = arc.start[0];
      p0y[j] = arc.start[1];
      ax[j] = arc.control[0];
      ay[j] = arc.control[1];
      p2x[j] = arc.end[0];
      p2y[j] = arc.end[1];
      weight[j] = arc.weight;
      sidedJoin[j] = before !== after ? 1 : 0;
      return {
        phase: phases[j]!,
        before,
        after,
      };
    },
  );
  const section: IAutoMovieViewChain.ISection = {
    input,
    arcs,
    joins,
    fault: null,
  };
  const compiled: ICompiledChainSection = {
    count: K,
    first: spanStart[0]!,
    spanStart,
    spanEnd,
    p0x,
    p0y,
    ax,
    ay,
    p2x,
    p2y,
    weight,
    sidedJoin,
  };
  COMPILED_CHAIN_SECTIONS.set(section, compiled);
  return section;
}
