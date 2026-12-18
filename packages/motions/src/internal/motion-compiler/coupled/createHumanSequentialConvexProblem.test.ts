import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";
import { describe, expect, test } from "vitest";

import { HUMAN_SEQUENTIAL_CONVEX_DEFAULTS } from "./HUMAN_SEQUENTIAL_CONVEX_DEFAULTS";
import type { IHumanSequentialConvexConstraint } from "./IHumanSequentialConvexConstraint";
import type { IHumanSequentialConvexCost } from "./IHumanSequentialConvexCost";
import type { IHumanSequentialConvexFunctions } from "./IHumanSequentialConvexFunctions";
import { createHumanSequentialConvexProblem } from "./createHumanSequentialConvexProblem";
import { prepareHumanSequentialConvexMinimise } from "./prepareHumanSequentialConvexMinimise";

// Problems, starts and answers of tesseract-robotics/trajopt 23335de0,
// trajopt_sco/test/small-problems-unit.cpp and modeling-unit.cpp.

function unbounded(
  n: number,
  costs: readonly IHumanSequentialConvexCost[],
  constraints: readonly IHumanSequentialConvexConstraint[] = [],
): IHumanSequentialConvexFunctions {
  return {
    costs,
    constraints,
    low: new Array<number>(n).fill(-Infinity),
    high: new Array<number>(n).fill(Infinity),
  };
}

function solve(
  functions: IHumanSequentialConvexFunctions,
  start: readonly number[],
  parameters: Partial<IAutoMovieMotionHumanSequentialConvex.IParameters>,
): IAutoMovieMotionHumanSequentialConvex.IResult<
  readonly number[],
  IAutoMovieMotionHumanSequentialConvex.IEvaluation
> {
  return prepareHumanSequentialConvexMinimise(
    createHumanSequentialConvexProblem(functions),
    { ...HUMAN_SEQUENTIAL_CONVEX_DEFAULTS, ...parameters },
  )(start);
}

function expectNear(
  actual: readonly number[],
  expected: readonly number[],
  tolerance: number,
): void {
  actual.forEach((v: number, i: number): void => {
    expect(Math.abs(v - expected[i]!)).toBeLessThan(tolerance);
  });
}

const sq = (v: number): number => v * v;

describe("closest", () => {
  function closest(
    low: readonly number[],
    high: readonly number[],
    x: readonly number[],
  ): readonly number[] {
    return createHumanSequentialConvexProblem({
      costs: [],
      constraints: [],
      low,
      high,
    }).closest(x);
  }

  test("places a start a little inside the bounds it passes or touches", () => {
    expect(
      closest([-1, -1, -1, -1], [1, 1, 1, 1], [0, -2, 2, -1]),
    ).toEqual([0, -1 + 1e-3, 1 - 1e-3, -1 + 1e-3]);
  });

  test("takes the midpoint of bounds too narrow for the inset", () => {
    for (const x of [-1, 0, 0.25, 1])
      expect(closest([0, 0.5], [1e-3, 0.5], [x, x])).toEqual([0.5e-3, 0.5]);
  });

  test("leaves an unbounded variable alone and changes nothing twice", () => {
    expect(closest([-Infinity, -Infinity], [Infinity, 1], [-1e9, -1e9])).toEqual(
      [-1e9, -1e9],
    );
    const once: readonly number[] = closest([-1, 0], [1, 1e-3], [5, 5]);
    expect(closest([-1, 0], [1, 1e-3], once)).toEqual(once);
  });
});

describe("a constraint violates by the sum of its values", () => {
  const problem = createHumanSequentialConvexProblem(
    unbounded(
      2,
      [],
      [
        { g: ([a, b]): number[] => [a!, b!], equality: true },
        { g: ([a, b]): number[] => [a!, b!], equality: false },
      ],
    ),
  );

  test("an equality on both sides, an inequality above zero only", () => {
    expect(problem.evaluate([3, -2]).violations).toEqual([5, 3]);
  });
});

describe("small problems", () => {
  test("a separable quadratic", () => {
    const { status, x } = solve(
      unbounded(3, [
        {
          type: "function",
          full: false,
          f: ([a, b, c]): number => sq(a!) + sq(b! - 1) + sq(c! - 2),
        },
      ]),
      [3, 4, 5],
      { trustBoxSize: 100 },
    );
    expect(status).toBe("converged");
    expectNear(x, [0, 1, 2], 1e-3);
  });

  const NONSEPARABLE = {
    trustBoxSize: 100,
    minTrustBoxSize: 1e-5,
    minApproxImprove: 1e-6,
  };

  test("a coupled quadratic through its full Hessian", () => {
    const { status, x } = solve(
      unbounded(3, [
        {
          type: "function",
          full: true,
          f: ([a, b, c]): number =>
            sq(a! - b! + 3 * c!) + sq(a! - 1) + sq(c! - 2),
        },
      ]),
      [3, 4, 5],
      NONSEPARABLE,
    );
    expect(status).toBe("converged");
    expectNear(x, [1, 7, 2], 0.01);
  });

  test("the same quadratic stated as squared errors", () => {
    const { status, x } = solve(
      unbounded(3, [
        {
          type: "squared",
          g: ([a, b, c]): number[] => [a! - b! + 3 * c!, a! - 1, c! - 2],
        },
      ]),
      [3, 4, 5],
      NONSEPARABLE,
    );
    expect(status).toBe("converged");
    expectNear(x, [1, 7, 2], 0.01);
  });

  test("improvement is read against the magnitude of a negative merit", () => {
    const { status, x } = solve(
      unbounded(1, [
        { type: "function", full: false, f: ([a]): number => sq(a! - 3) - 100 },
      ]),
      [0],
      { minApproxImproveFrac: 1e-3, trustBoxSize: 1 },
    );
    expect(status).toBe("converged");
    expectNear(x, [3], 0.01);
  });

  test.each<
    [
      name: string,
      f: (x: readonly number[]) => number,
      g: (x: readonly number[]) => number,
      equality: boolean,
      start: readonly number[],
      answer: readonly number[],
    ]
  >([
    [
      "TP1",
      ([a, b]): number => sq(b! - sq(a!)) + sq(1 - a!),
      ([, b]): number => -1.5 - b!,
      false,
      [-2, 1],
      [1, 1],
    ],
    [
      "TP3",
      ([a, b]): number => b! + 1e-5 * sq(b! - a!),
      ([, b]): number => -b!,
      false,
      [10, 1],
      [0, 0],
    ],
    [
      "TP6",
      ([a]): number => sq(1 - a!),
      ([a, b]): number => 10 * (b! - sq(a!)),
      true,
      [10, 1],
      [1, 1],
    ],
    [
      "TP7",
      ([a, b]): number => Math.log(1 + sq(a!)) - b!,
      ([a, b]): number => sq(1 + sq(a!)) + sq(b!) - 4,
      true,
      [2, 2],
      [0, Math.sqrt(3)],
    ],
  ])("%s", (_, f, g, equality, start, answer) => {
    const { status, x } = solve(
      unbounded(
        2,
        [{ type: "function", full: true, f }],
        [{ g: (at): number[] => [g(at)], equality }],
      ),
      start,
      {
        maxIter: 1000,
        minTrustBoxSize: 1e-5,
        minApproxImprove: 1e-10,
        meritErrorCoeff: 1,
      },
    );
    expect(status).toBe("converged");
    expectNear(x, answer, 0.01);
  });
});

test("only the constraint that stays violated is priced higher", () => {
  // x >= 1 pulls against a cost whose slope at 1 is 40: the first coefficient,
  // 10, cannot hold it. y <= 5 is never near.
  const { status, x, coefficients } = solve(
    unbounded(
      2,
      [
        {
          type: "squared",
          g: ([a, b]): number[] => [a! + 1, b!],
          weights: [10, 1],
        },
      ],
      [
        { g: ([a]): number[] => [1 - a!], equality: false },
        { g: ([, b]): number[] => [b! - 5], equality: false },
      ],
    ),
    [2, 1],
    { trustBoxSize: 1 },
  );
  expect(status).toBe("converged");
  expectNear(x, [1, 0], 1e-3);
  expect(coefficients).toEqual([100, 10]);
});
