import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareNativePlaybackTime } from "./prepareNativePlaybackTime";

describe("prepareNativePlaybackTime", () => {
  test("reads the local second just after the instant", () => {
    const repeat = prepareNativePlaybackTime({ duration: 2, loop: "repeat" });
    // The seam belongs to the next leg.
    assert.equal(repeat(2), 0);
    assert.equal(repeat(2.5), 0.5);
    const mirror = prepareNativePlaybackTime({ duration: 2, loop: "mirror" });
    assert.equal(mirror(2.5), 1.5);
    const none = prepareNativePlaybackTime({ duration: 2, loop: "none" });
    assert.equal(none(-1), 0);
    assert.equal(none(3), 2);
  });

  test("holds a clip of no length or a negative one at 0", () => {
    assert.equal(prepareNativePlaybackTime({ duration: -1, loop: "repeat" })(5), 0);
  });
});
