import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../../../tooling/test-runner/src/support/unit";
import { wardrobeContact } from "./wardrobeContact";

describe("wardrobeContact", () => {
  test("grips with the hand on the named side over the stated seconds", () => {
    for (const [side, part] of [
      ["left", "leftHand"],
      ["right", "rightHand"],
    ] as const) {
      const contact: IAutoMovieMotionHumanContactWindow = wardrobeContact(
        "coat",
        side,
        0.4,
        1.25,
      );
      assert.equal(contact.part, part);
      assert.equal(contact.kind, "grip");
      assert.equal(contact.start, 0.4);
      assert.equal(contact.end, 1.25);
    }
  });

  test("takes custody of the prop unless it only steadies the receiver", () => {
    const custody: IAutoMovieMotionHumanContactWindow = wardrobeContact("coat", "left", 0, 1);
    const steady: IAutoMovieMotionHumanContactWindow = wardrobeContact("coat", "left", 0, 1, false);

    assert.deepStrictEqual(custody.support, { kind: "prop", subject: "coat", carries: true });
    assert.deepStrictEqual(steady.support, { kind: "prop", subject: "coat", carries: false });
  });
});
