import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { turned } from "./turned";

describe("turned", () => {
  test("adds the pelvis's, the spine's and the chest's twists", () => {
    assert.equal(
      turned({ hips: [5, 1, 4], spine: [9, 2, -10], chest: [0, 3, 25] }),
      19,
    );
  });

  test("reads an absent trunk joint as untwisted and ignores the others", () => {
    assert.equal(turned({}), 0);
    assert.equal(turned({ chest: [0, 0, -12], neck: [0, 0, 40] }), -12);
  });
});
