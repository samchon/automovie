import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { createQuadraticConstraintBasis } from "./createQuadraticConstraintBasis";

describe("createQuadraticConstraintBasis", () => {
  const close = (actual: number, expected: number) =>
    assert.ok(Math.abs(actual - expected) < 1e-12);

  test("factors one equation into its minimum-norm point and null space", () => {
    // x + y = 2: normal (1, 1) / sqrt 2, nearest point (1, 1), null space
    // along (1, -1) / sqrt 2.
    const basis = createQuadraticConstraintBasis(
      [{ indices: [0, 1], weights: [1, 1], lower: 2, upper: 2 }],
      [2],
      [false],
      2,
    );
    assert.equal(basis.refusal, null);
    assert.equal(basis.rank, 1);
    assert.deepEqual(basis.order, [0]);
    close(basis.divisors[0]!, Math.SQRT2);
    close(basis.particular[0]!, 1);
    close(basis.particular[1]!, 1);
    assert.equal(basis.range.length, 1);
    assert.equal(basis.nullspace.length, 1);
    const [nx, ny] = basis.nullspace[0]!;
    close(nx! + ny!, 0);
    close(Math.hypot(nx!, ny!), 1);
    const [rx, ry] = basis.range[0]!;
    close(rx! - ry!, 0);
    close(Math.abs(basis.triangular[0]![0]!), 1);
  });

  test("factors the first of free equations fixing one variable to zero", () => {
    const basis = createQuadraticConstraintBasis(
      [
        { indices: [0], weights: [3], lower: 0, upper: 0 },
        { indices: [0], weights: [-2], lower: 0, upper: 0 },
      ],
      [0, 0],
      [true, true],
      2,
    );
    assert.equal(basis.refusal, null);
    assert.equal(basis.rank, 1);
    assert.deepEqual(basis.equivalentFreeRows, [[0, 1]]);
    // The raw signed weight is the free equation's divisor.
    assert.deepEqual(basis.divisors, [3]);
  });

  test("drops a tautological zero row", () => {
    const basis = createQuadraticConstraintBasis(
      [{ indices: [0], weights: [0], lower: 0, upper: 0 }],
      [0],
      [false],
      2,
    );
    assert.equal(basis.refusal, null);
    assert.equal(basis.rank, 0);
    assert.equal(basis.nullspace.length, 2);
    assert.deepEqual(basis.particular, [0, 0]);
  });

  test("refuses inconsistent or overdetermined working sets", () => {
    const row = { indices: [0, 1], weights: [1, 1], lower: 0, upper: 0 };
    assert.equal(
      createQuadraticConstraintBasis(
        [{ indices: [0], weights: [0], lower: 1, upper: 1 }],
        [1],
        [false],
        1,
      ).refusal,
      "working-zero-normal-has-nonzero-endpoint",
    );
    assert.equal(
      createQuadraticConstraintBasis([row], [0, 0], [false], 2).refusal,
      "working-basis-endpoints-incomplete",
    );
    assert.equal(
      createQuadraticConstraintBasis(
        [row, row, row],
        [0, 1, 2],
        [false, false, false],
        2,
      ).refusal,
      "working-basis-has-unresolved-dependent-rows",
    );
  });
});
