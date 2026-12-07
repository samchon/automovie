
import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanKeyedSupportContactParameter } from "./prepareHumanKeyedSupportContactParameter";

test("refuses a keyed support's parameter with the given reason and repair", () => {
  const refused: AutoMovieMotionHumanRefusal = prepareHumanKeyedSupportContactParameter(
    "contacts",
    3,
    "too many contacts",
    "key at most two",
  );
  assert.ok(refused instanceof AutoMovieMotionHumanRefusal);
  assert.equal(refused.kind, "parameter");
  assert.equal(refused.axis, "contacts");
  assert.equal(refused.value, 3);
  assert.equal(refused.reason, "too many contacts");
  assert.equal(refused.fix, "key at most two");
});
