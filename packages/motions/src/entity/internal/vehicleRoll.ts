import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { prepareMonotoneInverse } from "./monotoneInverse";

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

  /* A trajectory state at a quadrature node, with the node's weight. */
  export interface INode {
    readonly state: ISample;
    readonly weight: number;
  }

  /* One grid piece and the states at its quadrature nodes; none if it has no length. */
  export interface IPiece {
    readonly start: number;
    readonly end: number;
    readonly nodes: readonly INode[];
  }

  export interface IPreparedGrid {
    readonly trajectory: IAutoMovieMotionTrajectory.IPlan;
    readonly start: number;
    readonly end: number;
    readonly pieces: readonly IPiece[];
  }

  /* A prepared roll. */
  export interface IPrepared {
    /* The roll at a time, metres; held before the start and after the end. */
    at(t: number): number;

    /* The roll's rate at a time, metres per second; 0 outside the trajectory. */
    rate(t: number): number;

    /*
     * The first time an unsigned roll reaches a length
     * (`prepareMonotoneInverse`); meaningless for a signed roll that reverses.
     */
    when(length: number): number;
  }

  /* Prepare the fixed quadrature points before deriving any wheel tracks. */
  export function prepareGrid(
    trajectory: IAutoMovieMotionTrajectory.IPlan,
  ): IPreparedGrid {
    const edges: number[] = grid(trajectory.knots);
    const pieces: IPiece[] = [];
    // Like Godot Curve3D::_bake, bind the common curve reads to the sample
    // grid. Every wheel and both its roll tracks reuse these exact states.
    for (let i: number = 1; i < edges.length; ++i) {
      const start: number = edges[i - 1]!;
      const end: number = edges[i]!;
      const half: number = (end - start) / 2;
      const middle: number = (start + end) / 2;
      pieces.push({
        start,
        end,
        nodes:
          end > start
            ? GAUSS.map(([node, weight]: readonly [number, number]): INode => {
                const { curvature, grade, reverse, speed } = trajectory.at(
                  middle + half * node,
                );
                return {
                  state: { curvature, grade, reverse, speed },
                  weight,
                };
              })
            : [],
      });
    }
    return { trajectory, start: edges[0]!, end: edges.at(-1)!, pieces };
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
    const { trajectory, start, end, pieces } = grid;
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
      prepared?: readonly INode[],
    ): number {
      if (to <= from) return 0;
      const half: number = (to - from) / 2;
      const middle: number = (from + to) / 2;
      const nodes: readonly INode[] =
        prepared ??
        GAUSS.map(
          ([node, weight]: readonly [number, number]): INode => ({
            state: trajectory.at(middle + half * node),
            weight,
          }),
        );
      let total: number = 0;
      for (const each of nodes) total += each.weight * excess(each.state);
      return total * half;
    }
    // Each piece's start and the integral of the pieces before it.
    const prefixes: IPrefix[] = [];
    let before: number = 0;
    for (const piece of pieces) {
      prefixes.push({ start: piece.start, before });
      before = before + integrate(piece.start, piece.end, piece.nodes);
    }
    const prefixesBy: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        prefixes.length,
        (index: number): number => prefixes[index]!.start,
      );
    function at(t: number): number {
      const clamped: number = Math.min(end, Math.max(start, t));
      const prefix: IPrefix = prefixes[prefixesBy(clamped) - 1]!;
      const state: IAutoMovieMotionTrajectory.IState = trajectory.at(clamped);
      return (
        (signed ? state.progress : state.distance) +
        prefix.before +
        integrate(prefix.start, clamped)
      );
    }
    return {
      at,
      rate: (t: number): number => {
        if (t < start || t >= end) return 0;
        const state: IAutoMovieMotionTrajectory.IState = trajectory.at(t);
        return sign(state) * state.speed * factor(state);
      },
      when: prepareMonotoneInverse(at, start, end),
    };
  }

  /*
   * The trajectory's knots with each interval cut into `PIECES` equal pieces:
   * the grid every integral and crossing search on a trajectory runs over.
   */
  export function grid(knots: readonly number[]): number[] {
    const edges: number[] = [knots[0]!];
    for (let i: number = 1; i < knots.length; ++i) {
      const start: number = knots[i - 1]!;
      const end: number = knots[i]!;
      for (let step: number = 1; step < vehicleRoll.PIECES; ++step)
        edges.push(start + ((end - start) * step) / vehicleRoll.PIECES);
      edges.push(end);
    }
    return edges;
  }

  /* Pieces each knot interval is cut into. */
  export const PIECES: number = 4;
}

/*
 * A piece's start and the roll integral over the pieces before it.
 */
interface IPrefix {
  start: number;
  before: number;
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

