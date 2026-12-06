import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { slotOf } from "./slotOf";

describe("slotOf", () => {
  test("returns the slot a bone already holds without appending", () => {
    const bones: AutoMovieHumanoidBone[] = ["leftLowerLeg", "leftFoot"];
    assert.equal(slotOf(bones, "leftFoot"), 1);
    assert.deepEqual(bones, ["leftLowerLeg", "leftFoot"]);
  });

  test("appends a new bone and returns its new slot", () => {
    const bones: AutoMovieHumanoidBone[] = ["leftLowerLeg"];
    assert.equal(slotOf(bones, "leftToes"), 1);
    assert.equal(slotOf(bones, "leftFoot"), 2);
    assert.equal(slotOf(bones, "leftToes"), 1);
    assert.deepEqual(bones, ["leftLowerLeg", "leftToes", "leftFoot"]);
  });
});
