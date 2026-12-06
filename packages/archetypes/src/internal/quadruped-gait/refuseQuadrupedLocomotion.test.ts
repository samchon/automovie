import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { refuseQuadrupedLocomotion } from "./refuseQuadrupedLocomotion";

describe("refuseQuadrupedLocomotion", (): void => {
  test("throws one parameter refusal naming the axis, value and reason", (): void => {
    assert.throws(
      (): never => refuseQuadrupedLocomotion("table.reference", -2, "supply a positive value"),
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal &&
        error.archetype === "quadrupedLocomotion" &&
        error.axis === "table.reference" &&
        error.value === -2 &&
        error.reason === "supply a positive value",
    );
  });
});
