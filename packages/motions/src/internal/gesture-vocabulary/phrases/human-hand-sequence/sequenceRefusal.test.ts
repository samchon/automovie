
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { sequenceRefusal } from "./sequenceRefusal";

describe("sequenceRefusal", () => {
  test("refuses the named axis as a parameter with its reason, without throwing", () => {
    const refusal: AutoMovieMotionHumanRefusal = sequenceRefusal("keys[0].digits", [], "a key needs a digit", "name a digit");
    assert.ok(refusal instanceof AutoMovieMotionHumanRefusal);
    assert.equal(refusal.kind, "parameter");
    assert.equal(refusal.axis, "keys[0].digits");
    assert.equal(refusal.reason, "a key needs a digit");
  });
});
