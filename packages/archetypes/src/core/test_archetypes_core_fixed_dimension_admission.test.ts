import {
  AutoMovieArchetypeRefusal,
  AutoMovieArchetypeSeat,
} from "../index";
import { TestValidator } from "../../../../test/src/support/TestValidator";
import assert from "node:assert/strict";

/**
 * A seat admits an authored height inside its band through its shared draw
 * session.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the valid height and the refusal of out-of-band values, alongside saved seed replay.
 * @evidence contracts/development/testing.md#behavioral-verification Builds a real dining seat and checks its exact fixed height. Exercises the same producer with out-of-band values and confirms the structured refusal, original value and cited dimension range.
 * @evidence contracts/development/testing.md#independent-expectations The dining range runs from 0.43 to 0.457 metres. Height 0.44 belongs to that interval, while 0.5 and an unbounded infinity lie above it. Both seed forms have the same historically supported text representation.
 */
export function test_archetypes_core_fixed_dimension_admission(): void {
  function create(
    seatHeight: number,
  ): ReturnType<typeof AutoMovieArchetypeSeat.create> {
    return AutoMovieArchetypeSeat.create({ kind: "dining", seatHeight });
  }
  TestValidator.equals(
    "a numeric authored value is preserved",
    create(0.44).dimensions.seatHeight,
    0.44,
  );

  const outside: readonly number[] = [0.5, Infinity];
  for (const value of outside)
    assert.throws(
      () => create(value),
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal &&
        error.kind === "parameter" &&
        error.archetype === "seat" &&
        error.axis === "seatHeight" &&
        Object.is(error.value, value) &&
        error.feasible?.kind === "range" &&
        error.feasible.minimum === 0.43 &&
        error.feasible.maximum === 0.457 &&
        error.feasible.unit === "m",
    );
  const numericSeed = AutoMovieArchetypeSeat.create({ kind: "dining" }, 31);
  const savedSeed = AutoMovieArchetypeSeat.create(
    { kind: "dining" },
    "31" as unknown as number,
  );
  TestValidator.equals(
    "the historical seed text replays the same dimensions",
    savedSeed.dimensions,
    numericSeed.dimensions,
  );
}
