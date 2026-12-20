import assert from "node:assert/strict";
import { describe, test } from "vitest";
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
    for (const loop of ["none", "repeat", "mirror"] as const)
      assert.equal(prepareNativePlaybackTime({ duration: 0, loop })(3), 0);
  });

  test("holds, wraps or reflects a native second over a 4 s clip, before its start too", () => {
    const held = prepareNativePlaybackTime({ duration: 4, loop: "none" });
    const wrapped = prepareNativePlaybackTime({ duration: 4, loop: "repeat" });
    const reflected = prepareNativePlaybackTime({ duration: 4, loop: "mirror" });
    // Repeat: t mod 4. Mirror: t mod 8, folded as 8 - that above 4.
    for (const [t, none, repeat, mirror] of [
      [1, 1, 1, 1],
      [5, 4, 1, 3],
      [9, 4, 1, 1],
      [-1, 0, 3, 1],
      [-5, 0, 3, 3],
    ] as const) {
      assert.equal(held(t), none, `none at ${t}`);
      assert.equal(wrapped(t), repeat, `repeat at ${t}`);
      assert.equal(reflected(t), mirror, `mirror at ${t}`);
    }
  });

  test("refuses a loop over an unbounded clip", () => {
    assert.throws(() => prepareNativePlaybackTime({ duration: Infinity, loop: "repeat" }), {
      message: "Use a positive source leg with distinct projected seams.",
    });
  });
});
