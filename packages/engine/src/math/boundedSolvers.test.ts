import { AutoMovieEngineMath as MathEngine } from "@automovie/engine";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit.ts";

type Displacement = Parameters<typeof MathEngine.solveBoundedDisplacement>[0];
type Constraint = Displacement["constraints"][number];

describe("bounded displacement", () => {
  const base: Displacement = {
    mass: [1, 1], upper: [3, 3], constraints: [], tolerance: 1e-7, maximumRounds: 40,
  };

  test("keeps unconstrained travel at zero and batches the strongest row per slot", () => {
    const solve = MathEngine.solveBoundedDisplacement;
    const zero = solve(base);
    assert.deepEqual(zero.travel, [0, 0]);
    assert.equal(zero.status, null);
    const grouped = {
      ...base,
      constraints: [row([0], [1], 0.5), row([0], [1], 1), row([1], [1], 2), row([1], [1], 1)],
    };
    const result = solve(grouped);
    travelNear(result.travel, [1, 2]);
    assert.ok(result.violation <= 1e-7);
    assert.equal(result.rounds, 2);
    assert.throws(() => solve({ ...grouped, maximumRounds: 1 }), /rounds 1/);
  });

  test("activates a coupled row after the first slot moves and leaves independent slots at zero", () => {
    const active = MathEngine.solveBoundedDisplacement({
      ...base,
      constraints: [row([0], [1], 1), row([0, 1], [-1, 1], 0, null, 1), row([0], [1], null, 2, 2)],
    });
    travelNear(active.travel, [1, 1]);
    const input = {
      ...base, mass: [1, 4, 2], upper: [1, 1, 1], tolerance: 1e-13,
      constraints: [row([1], [1e-8], 1e-8)],
    };
    const initial = structuredClone(input);
    const narrow = MathEngine.solveBoundedDisplacement(input);
    assert.equal(narrow.travel[0], 0);
    near(narrow.travel[1]!, 1, 1e-7);
    assert.equal(narrow.travel[2], 0);
    assert.deepEqual(input, initial);
  });

  test("rejects malformed controls, infeasibility, and an unsatisfied constant row", () => {
    for (const [patch, diagnostic] of [
      [{ tolerance: 0 }, /tolerance/],
      [{ maximumRounds: 0 }, /budget/],
      [{ mass: [-1, 1] }, /positive masses/],
      [{ upper: [1] }, /matching/],
      [{ upper: [-1, 1] }, /ordered/],
      [{ constraints: [row([2], [1], -1)] }, /indices/],
      [{ constraints: [row([0], [1], 4)] }, /status 2/],
      [{ upper: [0, 0], tolerance: 1e-15, constraints: [row([0], [1], 1e-12)] }, /did not converge/],
      [{ constraints: [row([0], [0], 1)] }, /constant rows/],
    ] satisfies [Partial<Displacement>, RegExp][]) {
      assert.throws(() => MathEngine.solveBoundedDisplacement({ ...base, ...patch }), diagnostic);
    }
    assert.deepEqual(
      MathEngine.solveBoundedDisplacement({ ...base, constraints: [row([], [], 0)] }).travel,
      [0, 0],
    );
  });
});

describe("assignment and preferred position", () => {
  test("assigns distinct columns at least total cost and refuses malformed matrices", () => {
    assert.deepEqual(MathEngine.assignMinimumCost([[4, 1, 3], [2, 0, 5], [3, 2, 2]]), [1, 0, 2]);
    assert.deepEqual(MathEngine.assignMinimumCost([[1, 2, 3], [2, 4, 6]]), [1, 0]);
    assert.deepEqual(MathEngine.assignMinimumCost([]), []);
    assert.throws(() => MathEngine.assignMinimumCost([[1], [2]]), /cannot take distinct columns/);
    assert.throws(() => MathEngine.assignMinimumCost([[1, 2, 3], [4, 5]]), /row 1 has 2 columns, 3 expected/);
  });

  test("preserves interior preference and projects exterior preference onto the disc", () => {
    for (const [preferred, expected] of [
      [{ x: 0.25, y: 0.5 }, { x: 0.25, y: 0.5 }],
      [{ x: 3, y: 4 }, { x: 0.6, y: 0.8 }],
    ] as const) {
      const result = MathEngine.solveHalfPlaneProgram([], 1, preferred);
      assert.ok(result.feasible);
      near(result.point.x, expected.x);
      near(result.point.y, expected.y);
    }
  });
});

describe("pinned elastica", () => {
  test("matches the straight and half-parameter shapes with a bounded inverse", () => {
    const parameter = MathEngine.preparePinnedElasticaParameter();
    near(MathEngine.pinnedElasticaChord(0), 1);
    assert.equal(MathEngine.preparePinnedElasticaSlope(0)(0.25), 0);
    assert.equal(MathEngine.pinnedElasticaCurvature(0, 2), 0);
    assert.equal(parameter(1), 0);
    assert.equal(parameter(1.5), 0);
    // Complete elliptic integral K(1/2); the formula gives curvature per metre.
    const kHalf = 1.8540746773013719;
    near(MathEngine.pinnedElasticaCurvature(0.5, 2), 2 * Math.SQRT1_2 * kHalf);
    near(parameter(MathEngine.pinnedElasticaChord(0.5)), 0.5, 1e-9);
    const slope = MathEngine.preparePinnedElasticaSlope(0.5);
    near(slope(0), Math.PI / 2, 1e-9);
    near(slope(0.5), 0);
    assert.throws(
      () => parameter(MathEngine.pinnedElasticaChord(MathEngine.PINNED_ELASTICA_HIGHEST)),
      /shortens to/,
    );
  });
});

function row(
  indices: number[], weights: number[],
  lower: number | null, upper: number | null = null, group: number = 0,
): Constraint {
  return { row: { indices, weights, lower, upper }, group };
}

function travelNear(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value, index) => near(value, expected[index]!, 1e-6));
}

function near(actual: number, expected: number, tolerance: number = 1e-12): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `Expected ${actual} within ${tolerance} of ${expected}.`);
}
