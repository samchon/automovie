import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareNormalizeClipTime } from "./prepareNormalizeClipTime";

describe("prepareNormalizeClipTime", () => {
  test("holds, wraps or reflects a native second over a 4 s clip", () => {
    const held = prepareNormalizeClipTime(4, "none");
    const wrapped = prepareNormalizeClipTime(4, "repeat");
    const reflected = prepareNormalizeClipTime(4, "mirror");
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

  test("holds a clip of no length at 0 whatever its loop", () => {
    for (const loop of ["none", "repeat", "mirror"] as const)
      assert.equal(prepareNormalizeClipTime(0, loop)(3), 0);
  });

  test("refuses a loop over an unbounded clip", () => {
    assert.throws(() => prepareNormalizeClipTime(Infinity, "repeat"), {
      message: "Use a positive source leg with distinct projected seams.",
    });
  });
});
