import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { missing } from "./missing";

describe("missing", () => {
  test("refuses the prop's missing site by affordance with the site to supply", () => {
    assert.throws(
      () => missing("guitar", "lowE", "a string needs an affordance"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "affordance" &&
        error.value === "lowE" &&
        error.fix === 'supply the instrument site "lowE"',
    );
  });
});
