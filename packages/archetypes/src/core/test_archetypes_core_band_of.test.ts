import { AutoMovieArchetypeBand } from "../index";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * `AutoMovieArchetypeBand.of` records a dimension's ends with their unit and
 * source, `provisional` only when it is true; `metres` is the same in metres.
 *
 * Scenarios:
 *
 * 1. Of("kg", 1, 2, "s") has no provisional field; with true it has one.
 * 2. Metres(0.5, 0.5, "s") is a fixed metre band.
 * 3. Ends out of order, 2 to 1, refuse.
 * 4. An unbounded band keeps its infinite end.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the authored units, length endpoints, optional provisional mark and unbounded ends.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public band factories on ordinary, provisional, fixed and malformed endpoint pairs. Checks the complete records, the range-order refusal and an unbounded end.
 * @evidence contracts/development/testing.md#independent-expectations Literal endpoints and unit labels determine each complete band. An equal bound is a fixed dimension. IEEE infinity is an unbounded end.
 */
export function test_archetypes_core_band_of(): void {
  TestValidator.equals(
    "a sourced band",
    AutoMovieArchetypeBand.of("kg", 1, 2, "s"),
    { minimum: 1, maximum: 2, unit: "kg", source: "s" },
  );
  TestValidator.equals(
    "a provisional band",
    AutoMovieArchetypeBand.of("kg", 1, 2, "s", true),
    { minimum: 1, maximum: 2, unit: "kg", source: "s", provisional: true },
  );
  TestValidator.equals(
    "a fixed metre band",
    AutoMovieArchetypeBand.metres(0.5, 0.5, "s"),
    { minimum: 0.5, maximum: 0.5, unit: "m", source: "s" },
  );
  TestValidator.error("ends out of order", (): unknown =>
    AutoMovieArchetypeBand.of("m", 2, 1, "s"),
  );
  TestValidator.equals(
    "an unbounded band",
    AutoMovieArchetypeBand.metres(0, Infinity, "s"),
    { minimum: 0, maximum: Infinity, unit: "m", source: "s" },
  );
}
