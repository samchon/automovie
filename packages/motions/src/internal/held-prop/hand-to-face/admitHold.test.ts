import type { IAutoMovieMotionHumanHandToFaceHold } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { admitHold } from "./admitHold";

describe("admitHold", () => {
  test("tags a bare number as a fixed hold", () => {
    assert.deepEqual(admitHold(1.5), { type: "seconds", duration: 1.5 });
  });

  test("tags an untagged range as a drawn hold", () => {
    assert.deepEqual(
      admitHold({ between: { minimumDuration: 1.6, maximumDuration: 2.1 } }),
      { type: "range", between: { minimumDuration: 1.6, maximumDuration: 2.1 } },
    );
  });

  test("passes a tagged hold through as given", () => {
    const hold: IAutoMovieMotionHumanHandToFaceHold = { type: "seconds", duration: 2 };
    assert.equal(admitHold(hold), hold);
  });
});
