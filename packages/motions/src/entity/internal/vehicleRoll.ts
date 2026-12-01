import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { monotoneInverse } from "./monotoneInverse";

/*
 * A body point's roll along a trajectory: the path length a wheel at a fixed
 * place on the body covers, as a pure function of film seconds.
 *
 * A signed roll is positive rolling forward: the trajectory's progress plus the
 * integral of `sign · speed · (factor(state) − 1)`, where `factor` is the
 * point's path length per metre of the trajectory point's (1 on a straight) and
 * `sign` is −1 on a reversed stretch. An unsigned roll is the total path
 * length covered, the trajectory's distance plus the integral of
 * `speed · (factor(state) − 1)`; it never decreases, so it is the clock a
 * published cycle turns on. Each knot interval of the trajectory is smooth, so it
 * is cut into `PIECES` and each piece is integrated by the fixed 5-point
 * Gauss–Legendre rule (Abramowitz and Stegun, Handbook of Mathematical
 * Functions, 1964, table 25.4); the totals before each piece are prefix sums,
 * so a read costs one partial piece. A point whose factor is 1 throughout, such
 * as any wheel on a straight, rolls exactly the trajectory's progress or distance,
 * with no quadrature error.
 */
export namespace vehicleRoll {
  /* The trajectory fields that determine a wheel's quadrature integrand. */
  export interface ISample {
    readonly curvature: number;
    readonly grade: number;
    readonly reverse: boolean;
    readonly speed: number;
  }

  export interface IPreparedGrid {
    readonly trajectory: IAutoMovieMotionTrajectory.IPlan;
    readonly edges: readonly number[];
    readonly samples: readonly (readonly ISample[])[];
  }

  /* A prepared roll. */
  export interface IPrepared {
    /* The roll at a film second, metres; held before the start and after the end. */
    at(seconds: number): number;

    /* The roll's rate at a film second, metres per second; 0 outside the trajectory. */
    rate(seconds: number): number;

    /*
     * The first film second an unsigned roll reaches a length
     * (`monotoneInverse`); meaningless for a signed roll that reverses.
     */
    when(length: number): number;
  }

  /* Prepare the fixed quadrature points before deriving any wheel tracks. */
  export function prepareGrid(
    trajectory: IAutoMovieMotionTrajectory.IPlan,
  ): IPreparedGrid {
    const edges: number[] = cut(trajectory.knots);
    const samples: ISample[][] = [];
    // Like Godot Curve3D::_bake, bind the common curve reads to the sample
    // grid. Every wheel and both its roll tracks reuse these exact states.
    for (let i: number = 1; i < edges.length; ++i) {
      const from: number = edges[i - 1]!;
      const to: number = edges[i]!;
      const half: number = (to - from) / 2;
      const middle: number = (from + to) / 2;
      samples.push(
        to > from
          ? GAUSS.map(([node]: readonly [number, number]): ISample => {
              const { curvature, grade, reverse, speed } = trajectory.at(
                middle + half * node,
              );
              return { curvature, grade, reverse, speed };
            })
          : [],
      );
    }
    return { trajectory, edges, samples };
  }

  /*
   * Prepare a point's roll.
   *
   * @param grid The trajectory and its prepared quadrature samples.
   * @param factor The point's path length per metre of the trajectory point's at
   *   a state, positive.
   * @param signed Whether reversed stretches roll backward.
   */
  export function prepare(
    grid: IPreparedGrid,
    factor: (state: ISample) => number,
    signed: boolean,
  ): IPrepared {
    const { trajectory, edges, samples } = grid;
    function sign(state: ISample): number {
      return signed && state.reverse ? -1 : 1;
    }
    function excess(state: ISample): number {
      const k: number = factor(state);
      // Formed from k − 1, so a factor of exactly 1 adds exactly nothing.
      return k === 1 ? 0 : sign(state) * state.speed * (k - 1);
    }
    function integrate(
      from: number,
      to: number,
      prepared?: readonly ISample[],
    ): number {
      if (to <= from) return 0;
      const half: number = (to - from) / 2;
      const middle: number = (from + to) / 2;
      let total: number = 0;
      for (let i: number = 0; i < GAUSS.length; ++i) {
        const [node, weight] = GAUSS[i]!;
        const state: ISample =
          prepared === undefined
            ? trajectory.at(middle + half * node)
            : prepared[i]!;
        total += weight * excess(state);
      }
      return total * half;
    }
    const before: number[] = [0];
    for (let i: number = 1; i < edges.length; ++i)
      before.push(
        before[i - 1]! + integrate(edges[i - 1]!, edges[i]!, samples[i - 1]),
      );
    const first: number = edges[0]!;
    const last: number = edges.at(-1)!;
    function at(seconds: number): number {
      const time: number = Math.min(last, Math.max(first, seconds));
      const i: number = piece(edges, time);
      const state: IAutoMovieMotionTrajectory.IState = trajectory.at(time);
      return (
        (signed ? state.progress : state.distance) +
        before[i]! +
        integrate(edges[i]!, time)
      );
    }
    return {
      at,
      rate: (seconds: number): number => {
        if (seconds < first || seconds > last) return 0;
        const state: IAutoMovieMotionTrajectory.IState = trajectory.at(seconds);
        return sign(state) * state.speed * factor(state);
      },
      when: (length: number): number =>
        monotoneInverse(at, first, last, length),
    };
  }

  /*
   * The trajectory's knots with each interval cut into `PIECES` equal pieces:
   * the grid every integral and crossing search on a trajectory runs over.
   */
  export function grid(knots: readonly number[]): number[] {
    return cut(knots);
  }

  /* Pieces each knot interval is cut into. */
  export const PIECES: number = 4;
}

/*
 * The 5-point Gauss–Legendre nodes on [−1, 1] and their weights.
 */
const GAUSS: readonly (readonly [number, number])[] = [
  [0, 128 / 225],
  [-Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3, (322 + 13 * Math.sqrt(70)) / 900],
  [Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3, (322 + 13 * Math.sqrt(70)) / 900],
  [-Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3, (322 - 13 * Math.sqrt(70)) / 900],
  [Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3, (322 - 13 * Math.sqrt(70)) / 900],
];

/*
 * The knots, each interval cut into equal pieces.
 */
function cut(knots: readonly number[]): number[] {
  const edges: number[] = [knots[0]!];
  for (let i: number = 1; i < knots.length; ++i) {
    const from: number = knots[i - 1]!;
    const to: number = knots[i]!;
    for (let step: number = 1; step < vehicleRoll.PIECES; ++step)
      edges.push(from + ((to - from) * step) / vehicleRoll.PIECES);
    edges.push(to);
  }
  return edges;
}

/*
 * The index of the piece that holds a second: the last edge at or before it,
 * and never the final edge, so the piece has an end.
 */
function piece(edges: readonly number[], seconds: number): number {
  let low: number = 0;
  let high: number = edges.length - 1;
  while (high - low > 1) {
    const middle: number = (low + high) >>> 1;
    if (edges[middle]! <= seconds) low = middle;
    else high = middle;
  }
  return low;
}
