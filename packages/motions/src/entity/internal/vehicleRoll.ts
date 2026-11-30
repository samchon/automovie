import type { IAutoMovieMotionCourse } from "@automovie/interface";

import { monotoneInverse } from "./monotoneInverse";

/*
 * A body point's roll along a course: the path length a wheel at a fixed
 * place on the body covers, as a pure function of film seconds.
 *
 * A signed roll is positive rolling forward: the course's progress plus the
 * integral of `sign · speed · (factor(state) − 1)`, where `factor` is the
 * point's path length per metre of the course point's (1 on a straight) and
 * `sign` is −1 on a reversed stretch. An unsigned roll is the total path
 * length covered, the course's distance plus the integral of
 * `speed · (factor(state) − 1)`; it never decreases, so it is the clock a
 * published cycle turns on. Each knot interval of the course is smooth, so it
 * is cut into `PIECES` and each piece is integrated by the fixed 5-point
 * Gauss–Legendre rule (Abramowitz and Stegun, Handbook of Mathematical
 * Functions, 1964, table 25.4); the totals before each piece are prefix sums,
 * so a read costs one partial piece. A point whose factor is 1 throughout, such
 * as any wheel on a straight, rolls exactly the course's progress or distance,
 * with no quadrature error.
 */
export namespace vehicleRoll {
  /* A prepared roll. */
  export interface IPrepared {
    /* The roll at a film second, metres; held before the start and after the end. */
    at(seconds: number): number;

    /* The roll's rate at a film second, metres per second; 0 outside the course. */
    rate(seconds: number): number;

    /*
     * The first film second an unsigned roll reaches a length
     * (`monotoneInverse`); meaningless for a signed roll that reverses.
     */
    when(length: number): number;
  }

  /*
   * Prepare a point's roll.
   *
   * @param course The planned course.
   * @param factor The point's path length per metre of the course point's at
   *   a state, positive.
   * @param signed Whether reversed stretches roll backward.
   */
  export function prepare(
    course: IAutoMovieMotionCourse.IPlan,
    factor: (state: IAutoMovieMotionCourse.IState) => number,
    signed: boolean,
  ): IPrepared {
    const edges: number[] = cut(course.knots);
    function sign(state: IAutoMovieMotionCourse.IState): number {
      return signed && state.reverse ? -1 : 1;
    }
    function excess(seconds: number): number {
      const state: IAutoMovieMotionCourse.IState = course.at(seconds);
      const k: number = factor(state);
      // Formed from k − 1, so a factor of exactly 1 adds exactly nothing.
      return k === 1 ? 0 : sign(state) * state.speed * (k - 1);
    }
    function integrate(from: number, to: number): number {
      if (to <= from) return 0;
      const half: number = (to - from) / 2;
      const middle: number = (from + to) / 2;
      let total: number = 0;
      for (const [node, weight] of GAUSS)
        total += weight * excess(middle + half * node);
      return total * half;
    }
    const before: number[] = [0];
    for (let i: number = 1; i < edges.length; ++i)
      before.push(before[i - 1]! + integrate(edges[i - 1]!, edges[i]!));
    const first: number = edges[0]!;
    const last: number = edges.at(-1)!;
    function at(seconds: number): number {
      const time: number = Math.min(last, Math.max(first, seconds));
      const i: number = piece(edges, time);
      const state: IAutoMovieMotionCourse.IState = course.at(time);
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
        const state: IAutoMovieMotionCourse.IState = course.at(seconds);
        return sign(state) * state.speed * factor(state);
      },
      when: (length: number): number =>
        monotoneInverse(at, first, last, length),
    };
  }

  /*
   * The course's knots with each interval cut into `PIECES` equal pieces:
   * the grid every integral and crossing search on a course runs over.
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
