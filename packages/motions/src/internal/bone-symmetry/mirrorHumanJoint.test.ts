import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { mirrorHumanJoint } from "./mirrorHumanJoint";

/**
 * `mirrorHumanJoint` is a joint record seen in the median plane's mirror: a
 * record on a side is renamed to the other side with its clinical angles as
 * they are, and a midline record has its lateral bend and twist negated.
 */
describe("mirrorHumanJoint", () => {
  test("renames a side's record and negates a midline record's lateral angles", () => {
    assert.deepEqual(
      mirrorHumanJoint({
        bone: "leftLowerArm",
        flexion: 40,
        abduction: 5,
        twist: -20,
      }),
      { bone: "rightLowerArm", flexion: 40, abduction: 5, twist: -20 },
    );
    assert.deepEqual(
      mirrorHumanJoint({ bone: "spine", flexion: 10, abduction: 6, twist: -8 }),
      { bone: "spine", flexion: 10, abduction: -6, twist: 8 },
    );
  });
});
