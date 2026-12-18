import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";
import { describe, expect, test } from "vitest";

import { HUMAN_SEQUENTIAL_CONVEX_DEFAULTS } from "./HUMAN_SEQUENTIAL_CONVEX_DEFAULTS";
import { prepareHumanSequentialConvexMinimise } from "./prepareHumanSequentialConvexMinimise";

// The control flow of BasicTrustRegionSQP::optimize, tesseract-robotics/trajopt
// 23335de0, on one-variable problems solved by hand.

type Evaluation = IAutoMovieMotionHumanSequentialConvex.IEvaluation;
type Problem = IAutoMovieMotionHumanSequentialConvex.IProblem<
  number,
  Evaluation
>;

/** `x * x` with `x >= 1`, its convex model exact; fails in wide boxes. */
function parabola(solvable: (box: number) => boolean = () => true): {
  problem: Problem;
  visited: number[];
  boxes: number[];
} {
  const visited: number[] = [];
  const boxes: number[] = [];
  return {
    visited,
    boxes,
    problem: {
      closest: (x: number): number => x,
      evaluate: (x: number): Evaluation => {
        visited.push(x);
        return { objective: x * x, violations: [Math.max(0, 1 - x)] };
      },
      convexify: (
        x: number,
        _: Evaluation,
        [coefficient]: readonly number[],
      ): IAutoMovieMotionHumanSequentialConvex.IModel<number> => ({
        solve: (
          box: number,
        ): IAutoMovieMotionHumanSequentialConvex.IStep<number> => {
          boxes.push(box);
          if (!solvable(box))
            return { trial: x, merit: Infinity, failed: true };
          const least: number = Math.min(1, coefficient! / 2);
          const trial: number = Math.min(x + box, Math.max(x - box, least));
          return {
            trial,
            merit: trial * trial + coefficient! * Math.max(0, 1 - trial),
            failed: false,
          };
        },
      }),
    },
  };
}

describe("the trust region", () => {
  test("grows on every step of an exact model and ends on the constraint", () => {
    const { problem, visited } = parabola();
    const { status, x } = prepareHumanSequentialConvexMinimise(
      problem,
      HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
    )(3);
    expect(status).toBe("converged");
    expect(x).toBeCloseTo(1, 12);
    [3, 2.9, 2.75, 2.525, 2.1875, 1.68125, 1].forEach(
      (expected: number, i: number): void => {
        expect(visited[i]).toBeCloseTo(expected, 12);
      },
    );
  });

  test("shrinks when the merit gains less than the model promised", () => {
    // x^4 from 1 on its tangent: the step to -1 gains nothing, the step to 0.8
    // gains 0.59 of a promised 0.8.
    const boxes: number[] = [];
    const { status, x } = prepareHumanSequentialConvexMinimise<
      number,
      Evaluation
    >(
      {
        closest: (at: number): number => at,
        evaluate: (at: number): Evaluation => ({
          objective: at ** 4,
          violations: [],
        }),
        convexify: (
          at: number,
        ): IAutoMovieMotionHumanSequentialConvex.IModel<number> => ({
          solve: (
            box: number,
          ): IAutoMovieMotionHumanSequentialConvex.IStep<number> => {
            boxes.push(box);
            return {
              trial: at - box,
              merit: at ** 4 - 4 * at ** 3 * box,
              failed: false,
            };
          },
        }),
      },
      {
        ...HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
        trustBoxSize: 2,
        minTrustBoxSize: 0.2,
        maxIter: 1,
      },
    )(1);
    expect(boxes).toEqual([2, 0.2]);
    expect(x).toBeCloseTo(0.8, 12);
    expect(status).toBe("converged");
  });
});

describe("a convex model that cannot be solved", () => {
  test("is tried in smaller boxes, and the solve still reaches its answer", () => {
    const { problem, boxes } = parabola(
      (box: number): boolean => box < 0.05,
    );
    const { status, x } = prepareHumanSequentialConvexMinimise(
      problem,
      { ...HUMAN_SEQUENTIAL_CONVEX_DEFAULTS, trustExpandRatio: 1 },
    )(1.1);
    expect(boxes[0]).toBe(0.1);
    expect(boxes[1]).toBeCloseTo(0.01, 12);
    expect(status).toBe("converged");
    expect(x).toBeCloseTo(1, 3);
  });

  test("fails the solve where it started once the least box fails too", () => {
    const { problem, boxes } = parabola((): boolean => false);
    const { status, x } = prepareHumanSequentialConvexMinimise(
      problem,
      HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
    )(3);
    expect(status).toBe("failed");
    expect(x).toBe(3);
    expect(boxes).toHaveLength(4);
    expect(boxes.at(-1)).toBe(HUMAN_SEQUENTIAL_CONVEX_DEFAULTS.minTrustBoxSize);
  });
});

describe("the merit coefficients", () => {
  const CHEAP: IAutoMovieMotionHumanSequentialConvex.IParameters = {
    ...HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
    meritErrorCoeff: 1,
    trustBoxSize: 1,
  };

  test("rise until the constraint is met", () => {
    const { status, x, coefficients } = prepareHumanSequentialConvexMinimise(
      parabola().problem,
      CHEAP,
    )(0);
    expect(status).toBe("converged");
    expect(x).toBeCloseTo(1, 12);
    expect(coefficients).toEqual([10]);
  });

  test("leave the penalised minimum when none of them suffices", () => {
    const { status, x, evaluation } = prepareHumanSequentialConvexMinimise(
      parabola().problem,
      { ...CHEAP, maxMeritCoeffIncreases: 1 },
    )(0);
    expect(status).toBe("penaltyIterationLimit");
    expect(x).toBeCloseTo(0.5, 12);
    expect(evaluation.violations[0]).toBeCloseTo(0.5, 12);
  });
});

describe("the iteration limit", () => {
  test("is a finding while violated and no finding once every constraint holds", () => {
    const limited: IAutoMovieMotionHumanSequentialConvex.IParameters = {
      ...HUMAN_SEQUENTIAL_CONVEX_DEFAULTS,
      maxIter: 1,
    };
    const solve = prepareHumanSequentialConvexMinimise(
      parabola().problem,
      limited,
    );
    expect(solve(0).status).toBe("scoIterationLimit");
    expect(solve(3).status).toBe("converged");
  });
});
