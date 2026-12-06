import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { refuseEquineStanceArchetype } from "./refuseEquineStanceArchetype";

describe("refuseEquineStanceArchetype", (): void => {
  test("throws a parameter refusal naming the archetype, axis, value and reason", (): void => {
    assert.throws(
      (): never =>
        refuseEquineStanceArchetype(
          "horse",
          "pitch",
          95,
          "a rear pitches the trunk between 0 and 90 degrees",
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal &&
        error.kind === "parameter" &&
        error.archetype === "horse" &&
        error.axis === "pitch" &&
        error.value === 95 &&
        error.feasible === null &&
        error.reason === "a rear pitches the trunk between 0 and 90 degrees",
    );
  });
});
