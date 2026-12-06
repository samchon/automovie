import type { IAutoMovieJointConstraint } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { constraintOfClamp } from "./constraintOfClamp";
import { prepareConstraintClamp } from "./prepareConstraintClamp";

const CONSTRAINT: IAutoMovieJointConstraint = {
  flexion: { min: -10, max: 40 },
  abduction: { min: -20, max: 20 },
  twist: null,
};

describe("prepareConstraintClamp", (): void => {
  test("reads the rig frame once at preparation for a constrained joint and attaches the owned constraint", (): void => {
    let rigReads = 0;
    const clamp = prepareConstraintClamp("neck", CONSTRAINT, () => {
      rigReads += 1;
      return undefined;
    });
    assert.equal(rigReads, 1);
    assert.equal(constraintOfClamp(clamp), CONSTRAINT);

    assert.deepEqual(clamp({ bone: "neck", flexion: 60, abduction: -30, twist: 10 }), {
      bone: "neck",
      flexion: 40,
      abduction: -20,
      twist: 0,
    });
    clamp({ bone: "neck", flexion: 0, abduction: 0, twist: 0 });
    assert.equal(rigReads, 1);
  });

  test("skips reading the rig frame and leaves poses untouched when constraint is null", (): void => {
    let rigReads = 0;
    const clamp = prepareConstraintClamp("hips", null, () => {
      rigReads += 1;
      return undefined;
    });
    assert.equal(rigReads, 0);
    assert.equal(constraintOfClamp(clamp), null);
    const pose = { bone: "hips" as const, flexion: 120, abduction: -90, twist: 75 };
    assert.equal(clamp(pose), pose);
  });
});
