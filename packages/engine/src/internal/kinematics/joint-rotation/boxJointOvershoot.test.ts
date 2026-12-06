import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { boxJointOvershoot } from "./boxJointOvershoot";

describe("boxJointOvershoot", () => {
  const box: IAutoMovieJointConstraint = {
    flexion: { min: -20, max: 20 },
    abduction: null,
    twist: { min: 0, max: 90 },
  };

  test("returns a constraint without a swing-twist gate itself", () => {
    assert.equal(boxJointOvershoot(box), box);
    const nulled: IAutoMovieJointConstraint = { ...box, swingTwist: null };
    assert.equal(boxJointOvershoot(nulled), nulled);
  });

  test("copies a gated constraint with the gate set aside", () => {
    const gated: IAutoMovieJointConstraint = {
      ...box,
      swingTwist: { swingDeg: 40, twist: { min: -10, max: 10 } },
    } as IAutoMovieJointConstraint;
    const boxed: IAutoMovieJointConstraint = boxJointOvershoot(gated);
    assert.notEqual(boxed, gated);
    assert.deepEqual(boxed, { ...box, swingTwist: null });
    assert.notEqual(gated.swingTwist, null);
  });
});
