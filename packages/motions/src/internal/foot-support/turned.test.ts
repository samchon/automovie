import { qclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanSupportCarry } from "@automovie/interface";

import { HumanFootRotation } from "./HumanFootRotation";
import { turned } from "./turned";

test("keeps the rotation without a carry and turns it by the carry's turn first otherwise", () => {
  const rotation = HumanFootRotation(10, 5);
  assert.equal(turned(rotation, undefined), rotation);
  const carry = { turn: HumanFootRotation(90, 0) } as IAutoMovieMotionHumanSupportCarry.ICarry;
  // A heading-only carry adds its heading to the foot's.
  assert.ok(qclose(turned(rotation, carry), HumanFootRotation(100, 5), 1e-12));
});
