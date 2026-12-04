import { AutoMovieEngineMath } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose } from "../../../../test/src/support/numeric/nclose";

/**
 * `createQuadraticFactor` prepares sparse KKT solvers for the cone diagonals
 * of a conic program. Each returned solver owns its numerical factor.
 *
 * Fixture: minimize x0^2 + 4 x1^2 (diagonal 2, 8) subject to x0 + x1 = 3. Its
 * KKT system [[2, 0, 1], [0, 8, 1], [1, 1, -c]] against (0, 0, 3), with the
 * cone diagonal c, solves at c = 0 to x = (2.4, 0.6) with multiplier -4.8, and
 * at c = 1 to (12 / 13, 3 / 13, -24 / 13).
 *
 * Scenarios:
 *
 * 1. A prepared solver refuses a right-hand side with the wrong dimension.
 * 2. Two owners updated at c = 0 each solve to (2.4, 0.6, -4.8) within 1e-10, and
 *    overwriting a returned vector changes neither factor.
 * 3. Preparing a solver for c = 1 leaves both c = 0 solvers usable, and
 *    preparing another for c = 0 reproduces their solution.
 * 4. A 2048-variable chain x_i = x_{i+1}, each in [-10, 10], has a tree KKT graph,
 *    so its factor keeps at most 4 x 2048 nonzeros.
 * 5. `addQuadraticProduct` keeps exact sums: (1 + 2^-27)(1 - 2^-27) - 1 is -2^-54,
 *    2^1000 x 2^-1000 is 1, and MIN_VALUE x 1 stays MIN_VALUE.
 * 6. A mixed KKT factor refines distinct right-hand sides and stays usable
 *    after another factor changes the cone diagonal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names setup refusal, owner isolation, sparse chain storage, exact product accumulation and refinement of distinct right-hand sides.
 * @evidence contracts/development/testing.md#behavioral-verification Updates and solves resident factors independently, modifies one returned vector, counts the chain factor's entries and evaluates hard products. Reuses a factor for alternating right-hand sides after updating the cone diagonal.
 * @evidence contracts/development/testing.md#independent-expectations The written solution vectors give the expected right-hand sides by multiplication with the original KKT matrices. The chain graph is a tree. Multiplying the conjugate factors gives the stated binomial remainder. The mixed fixture's tolerance requires refinement of its signed diagonal shift.
 */
export function test_engine_geometry_quadratic_factor(): void {
  const data: ReturnType<
    typeof AutoMovieEngineMath.createQuadraticConicProgram
  > = AutoMovieEngineMath.createQuadraticConicProgram(
    AutoMovieEngineMath.assembleQuadraticProgram({
      diagonal: [2, 8],
      linear: [0, 0],
      rows: [{ indices: [0, 1], weights: [1, 1], lower: 3, upper: 3 }],
    }),
  );
  const first: ReturnType<typeof AutoMovieEngineMath.createQuadraticFactor> =
    AutoMovieEngineMath.createQuadraticFactor(data);
  const other: ReturnType<typeof AutoMovieEngineMath.createQuadraticFactor> =
    AutoMovieEngineMath.createQuadraticFactor(data);
  const rhs: Float64Array = Float64Array.from([0, 0, 3]);
  const firstSolve = first.update(Float64Array.from([0]));
  const otherSolve = other.update(Float64Array.from([0]));
  if (firstSolve === null || otherSolve === null)
    throw new Error("Could not factor the fixture's KKT system.");

  function solves(
    label: string,
    solve: typeof firstSolve | null,
    expected: number[],
  ): void {
    const x: Float64Array | undefined = solve?.(rhs);
    TestValidator.predicate(
      label,
      x !== undefined &&
        x.length === expected.length &&
        x.every(
          (v: number, i: number): boolean => Math.abs(v - expected[i]!) < 1e-10,
        ),
    );
  }
  const base: number[] = [2.4, 0.6, -4.8];

  // 1.
  TestValidator.equals(
    "wrong RHS dimension",
    firstSolve(rhs.subarray(0, 2)),
    undefined,
  );

  // 2.
  const returned: Float64Array | undefined = firstSolve(rhs);
  solves("first", firstSolve, base);
  solves("other", otherSolve, base);
  if (returned !== undefined) returned[0] = 999;
  solves("first after overwrite", firstSolve, base);

  // 3.
  solves("first at c = 1", first.update(Float64Array.from([1])), [
    12 / 13,
    3 / 13,
    -24 / 13,
  ]);
  solves("first c = 0 unchanged", firstSolve, base);
  solves("other c = 0 unchanged", otherSolve, base);
  solves("first recovered", first.update(Float64Array.from([0])), base);

  // 4.
  const size: number = 2048;
  const tree: ReturnType<typeof AutoMovieEngineMath.createQuadraticFactor> =
    AutoMovieEngineMath.createQuadraticFactor(
      AutoMovieEngineMath.createQuadraticConicProgram(
        AutoMovieEngineMath.assembleQuadraticProgram({
          diagonal: new Array<number>(size).fill(1),
          linear: new Array<number>(size).fill(-2),
          rows: [
            ...Array.from({ length: size - 1 }, (_: unknown, i: number) => ({
              indices: [i, i + 1],
              weights: [1, -1],
              lower: 0,
              upper: 0,
            })),
            ...Array.from({ length: size }, (_: unknown, i: number) => ({
              indices: [i],
              weights: [1],
              lower: -10,
              upper: 10,
            })),
          ],
        }),
      ),
    );
  TestValidator.predicate("linear storage", tree.nonzeros <= 4 * size);

  // 5.
  const sum: Float64Array = new Float64Array(2);
  function total(pairs: [number, number][]): number {
    sum.fill(0);
    for (const [a, b] of pairs)
      AutoMovieEngineMath.addQuadraticProduct(sum, 0, a, b);
    return sum[0]! + sum[1]!;
  }
  TestValidator.equals(
    "binomial remainder",
    total([
      [1 + 2 ** -27, 1 - 2 ** -27],
      [-1, 1],
    ]),
    -(2 ** -54),
  );
  TestValidator.equals(
    "exponent transfer",
    total([[2 ** 1000, 2 ** -1000]]),
    1,
  );
  TestValidator.equals(
    "subnormal",
    total([[Number.MIN_VALUE, 1]]),
    Number.MIN_VALUE,
  );

  // 6. Multiplication by the unshifted matrix gives the stated right-hand sides.
  // The maximum absolute row sum is 15. A signed diagonal shift of at least
  // 1e-8 moves the first solution by more than 2e-9, so 1e-10 requires refinement.
  const mixed = AutoMovieEngineMath.createQuadraticFactor({
    ...AutoMovieEngineMath.createQuadraticConicProgram(
      AutoMovieEngineMath.assembleQuadraticProgram({
        diagonal: [4, 8, 6],
        linear: [0, 0, 0],
        rows: [
          { indices: [0, 1, 2], weights: [1, -2, 1], lower: 0, upper: 0 },
          { indices: [1, 2], weights: [2, -1], lower: null, upper: 1 },
        ],
      }),
    ),
    edges: [
      { row: 0, column: 1, value: 1 },
      { row: 0, column: 2, value: -1 },
      { row: 1, column: 2, value: 2 },
    ],
  });
  const originalMixed = mixed.update(Float64Array.of(0, 2));
  const updatedMixed = mixed.update(Float64Array.of(0, 1));
  const mixedRhs = [3, -19, 18, 8, -5];
  const mixedSolution = [1, -2, 3, 4, -1];
  for (const [label, solve, rightHandSide, expected] of [
    ["mixed original", originalMixed, mixedRhs, mixedSolution],
    ["mixed updated", updatedMixed, [3, -19, 18, 8, -6], mixedSolution],
    [
      "mixed alternate",
      originalMixed,
      [-10, 16, -1, -4, -2],
      [-2, 1, 0, -3, 2],
    ],
    ["mixed replay", originalMixed, mixedRhs, mixedSolution],
  ] as const) {
    const result: Float64Array | undefined = solve?.(
      Float64Array.from(rightHandSide),
    );
    TestValidator.predicate(
      label,
      result !== undefined &&
        result.length === expected.length &&
        result.every((value, at) => nclose(value, expected[at]!, 1e-10)),
    );
  }
}
