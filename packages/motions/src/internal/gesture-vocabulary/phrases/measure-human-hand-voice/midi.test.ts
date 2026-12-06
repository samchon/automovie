import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { midi } from "./midi";

describe("midi", () => {
  test("admits the MIDI range's ends", () => {
    midi("pitch", 0);
    midi("pitch", 127);
  });

  test("refuses a pitch past either end or between integers", () => {
    for (const pitch of [-1, 128, 60.5])
      assert.throws(() => midi("pitch", pitch), AutoMovieMotionHumanRefusal);
  });
});
