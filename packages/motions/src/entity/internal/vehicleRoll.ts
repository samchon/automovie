import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import { prepareMonotoneInverse } from "./prepareMonotoneInverse";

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
    readonly distance: number;
    readonly curvature: number;
    readonly grade: number;
    readonly reverse: boolean;
    readonly speed: number;
  }

  /* The shared inputs of any roll at one clamped time. */
  export interface IRollSample extends IQuadrature {
    readonly piece: number;
    readonly distance: number;
    readonly progress: number;
    readonly terminal: boolean;
  }

  export interface IPreparedGrid {
    readonly trajectory: IAutoMovieMotionTrajectory.IPlan;
    readonly start: number;
    readonly end: number;
    readonly pieces: readonly IPiece[];
    /* Reuse the trajectory state when the pose already read it. */
    sample(t: number, state?: IAutoMovieMotionTrajectory.IState): IRollSample;
  }

  /* A prepared signed displacement. */
  export interface IPrepared {
    /* The roll at a time, metres; held before the start and after the end. */
    at(t: number): number;

    /* The roll from a sample read on the same grid, metres. */
    atSample(sample: IRollSample): number;

    /* The roll's rate at a time, metres per second; 0 outside the trajectory. */
    rate(t: number): number;
  }

  /* An unsigned distance and its monotone event clock. */
  export interface IPreparedDistance {
    at(t: number): number;
    rate(t: number): number;
    when(length: number): number;
  }

  export interface IPreparedRolls {
    readonly roll: IPrepared;
    readonly covered: IPreparedDistance;
  }

  export interface IPreparedBelts {
    readonly covered: readonly [IPreparedDistance, IPreparedDistance];
    rollAtSample(sample: IRollSample): readonly [number, number];
  }

  /* Prepare the fixed quadrature points before deriving any wheel tracks. */
  export function prepareGrid(
    trajectory: IAutoMovieMotionTrajectory.IPlan,
    knots: readonly number[] = trajectory.knots,
  ): IPreparedGrid {
    const edges: number[] = grid(knots);
    const start: number = edges[0]!;
    const end: number = edges.at(-1)!;
    function sampleNodes(
      from: number,
      to: number,
      half: number,
    ): readonly INode[] {
      if (to <= from) return [];
      const middle: number = (from + to) / 2;
      return GAUSS.map(([node, weight]: readonly [number, number]): INode => {
        const { distance, curvature, grade, reverse, speed } = trajectory.at(
          middle + half * node,
        );
        return { state: { distance, curvature, grade, reverse, speed }, weight };
      });
    }
    const pieces: IPiece[] = [];
    // Like Godot Curve3D::_bake, bind the common curve reads to the sample
    // grid. Every wheel and both its roll tracks reuse these exact states.
    for (let i: number = 1; i < edges.length; ++i) {
      const from: number = edges[i - 1]!;
      const to: number = edges[i]!;
      const half: number = (to - from) / 2;
      pieces.push({ start: from, half, nodes: sampleNodes(from, to, half) });
    }
    const firstAfter: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        pieces.length,
        (index: number): number => pieces[index]!.start,
      );
    return {
      trajectory,
      start,
      end,
      pieces,
      sample(
        t: number,
        state?: IAutoMovieMotionTrajectory.IState,
      ): IRollSample {
        const clamped: number = Math.min(end, Math.max(start, t));
        const index: number = firstAfter(clamped) - 1;
        const piece: IPiece = pieces[index]!;
        const { distance, progress } = state ?? trajectory.at(clamped);
        const half: number = (clamped - piece.start) / 2;
        const terminal: boolean = clamped === end;
        return {
          piece: index,
          distance,
          progress,
          terminal,
          half,
          nodes: terminal ? piece.nodes : sampleNodes(piece.start, clamped, half),
        };
      },
    };
  }

  /* Bind a wheel's signed roll and covered distance from the same factors. */
  export function prepareWheel(
    grid: IPreparedGrid,
    factor: (state: ISample) => number,
  ): IPreparedRolls {
    const roll: IIntegral = prepareIntegral();
    const covered: IIntegral = prepareIntegral();
    prepareIntegrals(grid, [roll, covered], (state, weight) => {
      const value: number = factor(state);
      roll.last += weight * excess(state, value, true);
      covered.last += weight * excess(state, value, false);
    });
    return {
      roll: prepareReader(grid, factor, true, roll),
      covered: prepareDistance(grid, factor, covered),
    };
  }

  /* Prepare both belt displacements and their independent covered clocks. */
  export function prepareBelts(
    grid: IPreparedGrid,
    factors: (state: ISample) => IBeltFactors,
  ): IPreparedBelts {
    const leftRoll: IIntegral = prepareIntegral();
    const leftCovered: IIntegral = prepareIntegral();
    const rightRoll: IIntegral = prepareIntegral();
    const rightCovered: IIntegral = prepareIntegral();
    prepareIntegrals(
      grid,
      [leftRoll, leftCovered, rightRoll, rightCovered],
      (state, weight) => {
        const { left, right }: IBeltFactors = factors(state);
        leftRoll.last += weight * excess(state, left, true);
        leftCovered.last += weight * excess(state, Math.abs(left), false);
        rightRoll.last += weight * excess(state, right, true);
        rightCovered.last += weight * excess(state, Math.abs(right), false);
      },
    );
    return {
      covered: [
        distance("left", leftCovered),
        distance("right", rightCovered),
      ],
      rollAtSample: ({ piece, progress, terminal, nodes, half }): readonly [
        number,
        number,
      ] => {
        const leftBefore: number = progress + leftRoll.prefixes[piece]!;
        const rightBefore: number = progress + rightRoll.prefixes[piece]!;
        if (terminal)
          return [leftBefore + leftRoll.last, rightBefore + rightRoll.last];

        // SciPy's vector quadrature evaluates all components at the same node
        // (_quad_vec.py, e29dcb65). Keep each belt's original summation order.
        let leftRemaining: number = 0;
        let rightRemaining: number = 0;
        for (const { state, weight } of nodes) {
          const { left, right }: IBeltFactors = factors(state);
          leftRemaining += weight * excess(state, left, true);
          rightRemaining += weight * excess(state, right, true);
        }
        return [
          leftBefore + leftRemaining * half,
          rightBefore + rightRemaining * half,
        ];
      },
    };

    function distance(
      side: keyof IBeltFactors,
      covered: IIntegral,
    ): IPreparedDistance {
      return prepareDistance(
        grid,
        (state: ISample): number => Math.abs(factors(state)[side]),
        covered,
      );
    }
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

  /* A trajectory state at a quadrature node, with the node's weight. */
  interface INode {
    readonly state: ISample;
    readonly weight: number;
  }

  /* The scaled interval and states for one Gauss–Legendre evaluation. */
  interface IQuadrature {
    readonly half: number;
    readonly nodes: readonly INode[];
  }

  /* A grid piece and its prepared quadrature. */
  interface IPiece extends IQuadrature {
    readonly start: number;
  }

  interface IBeltFactors {
    readonly left: number;
    readonly right: number;
  }

  interface IIntegral {
    readonly prefixes: number[];
    before: number;
    last: number;
  }

  function prepareIntegral(): IIntegral {
    return { prefixes: [], before: 0, last: 0 };
  }

  function prepareIntegrals(
    grid: IPreparedGrid,
    integrals: readonly IIntegral[],
    add: (state: ISample, weight: number) => void,
  ): void {
    for (const { nodes, half } of grid.pieces) {
      for (const integral of integrals) {
        integral.prefixes.push(integral.before);
        integral.last = 0;
      }
      for (const { state, weight } of nodes) add(state, weight);
      for (const integral of integrals) {
        integral.last *= half;
        integral.before += integral.last;
      }
    }
  }

  function prepareReader(
    grid: IPreparedGrid,
    factor: (state: ISample) => number,
    signed: boolean,
    { prefixes, last: fixedEnd }: IIntegral,
  ): IPrepared {
    const { trajectory, start, end } = grid;
    function atSample(sample: IRollSample): number {
      const before: number =
        (signed ? sample.progress : sample.distance) + prefixes[sample.piece]!;
      // The clamped end reuses the last piece's exact quadrature.
      const remaining: number = sample.terminal
        ? fixedEnd
        : integrate(sample, factor, signed);
      return before + remaining;
    }
    function at(t: number): number {
      return atSample(grid.sample(t));
    }
    return {
      at,
      atSample,
      rate: (t: number): number => {
        if (t < start || t >= end) return 0;
        const state: IAutoMovieMotionTrajectory.IState = trajectory.at(t);
        return sign(state, signed) * state.speed * factor(state);
      },
    };
  }

  function prepareDistance(
    grid: IPreparedGrid,
    factor: (state: ISample) => number,
    integral: IIntegral,
  ): IPreparedDistance {
    const { at, rate }: IPrepared = prepareReader(grid, factor, false, integral);
    return { at, rate, when: prepareMonotoneInverse(at, grid.start, grid.end) };
  }

  function integrate(
    { nodes, half }: IQuadrature,
    factor: (state: ISample) => number,
    signed: boolean,
  ): number {
    let total: number = 0;
    for (const { state, weight } of nodes)
      total += weight * excess(state, factor(state), signed);
    return total * half;
  }

  function excess(state: ISample, factor: number, signed: boolean): number {
    // Formed from k − 1, so a factor of exactly 1 adds exactly nothing.
    return factor === 1 ? 0 : sign(state, signed) * state.speed * (factor - 1);
  }

  function sign(state: ISample, signed: boolean): number {
    return signed && state.reverse ? -1 : 1;
  }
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
