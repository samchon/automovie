import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { admitQuadrupedPhase } from "./admitQuadrupedPhase";

describe("admitQuadrupedPhase", (): void => {
  test("advances the cumulative phase by the cell width over the stride period", (): void => {
    // Dyadic operands keep every sum exact.
    assert.equal(admitQuadrupedPhase("dog", 7 / 8, 1 / 2, 2, 3), 9 / 8);
    assert.equal(admitQuadrupedPhase("dog", 0, 1 / 4, 1, 1), 1 / 4);
  });

  test("admits a whole cycle that ends exactly at the plan's capacity", (): void => {
    assert.equal(admitQuadrupedPhase("dog", 2, 1, 1, 3), 3);
  });

  test("refuses every advance outside one representable cycle per cell", (): void => {
    for (const [label, phase, seconds, stride, cells] of [
      ["more than one cycle in a cell", 0, 5 / 4, 1, 3],
      ["a negative cell width", 1, -1 / 4, 1, 3],
      ["a zero cell width", 1, 0, 1, 3],
      ["a negative previous phase", -1 / 4, 1 / 4, 1, 3],
      ["a plan without cells", 0, 1 / 4, 1, 0],
      ["a quotient that overflows", 0, 1, Number.MIN_VALUE, 3],
      ["an advance the phase cannot represent", 1, Number.EPSILON / 4, 1, 3],
      ["a phase beyond the final cell", 3, 1 / 4, 1, 3],
    ] as const)
      assert.throws(
        (): number => admitQuadrupedPhase("dog", phase, seconds, stride, cells),
        (error: unknown): boolean =>
          error instanceof AutoMovieArchetypeRefusal &&
          error.archetype === "dog" &&
          error.axis === "gait.phasePlan",
        label,
      );
  });
});
