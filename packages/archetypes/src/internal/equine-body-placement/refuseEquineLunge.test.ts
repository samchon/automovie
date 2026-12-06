import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { refuseEquineLunge } from "./refuseEquineLunge";

describe("refuseEquineLunge", (): void => {
  test("refuses the named parameter with its value and reason", (): void => {
    assert.throws(
      () => refuseEquineLunge("horse", "reins[1].side", "left", "consecutive reins change sides"),
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal &&
        error.kind === "parameter" &&
        error.archetype === "horse" &&
        error.axis === "reins[1].side" &&
        error.value === "left" &&
        error.reason === "consecutive reins change sides" &&
        error.feasible === null,
    );
  });
});
