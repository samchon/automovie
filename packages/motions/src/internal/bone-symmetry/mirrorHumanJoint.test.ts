import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { mirrorHumanJoint } from "./mirrorHumanJoint";

/**
 * `mirrorHumanJoint` is a joint record seen in the median plane's mirror: a
 * record on a side is renamed to the other side with its clinical angles as
 * they are, and a midline record has its lateral bend and twist negated.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the side rename and the midline record's negated lateral angles.
 * @evidence contracts/development/testing.md#behavioral-verification Mirrors a forearm record and a spine record with every axis authored.
 * @evidence contracts/development/testing.md#independent-expectations Clinical angles are side-relative, so the forearm keeps 40, 5 and −20; the spine's abduction 6 and twist −8 change sign in the reflection.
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
