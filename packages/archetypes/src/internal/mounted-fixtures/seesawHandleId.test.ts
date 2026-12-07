import assert from "node:assert/strict";
import { test } from "vitest";
import { seesawHandleId } from "./seesawHandleId";

test("names the front handles at +z and the rear handles at -z, per hand", (): void => {
  assert.equal(seesawHandleId(1, "Left"), "frontLeftHandle");
  assert.equal(seesawHandleId(1, "Right"), "frontRightHandle");
  assert.equal(seesawHandleId(-1, "Left"), "rearLeftHandle");
  assert.equal(seesawHandleId(-1, "Right"), "rearRightHandle");
});
