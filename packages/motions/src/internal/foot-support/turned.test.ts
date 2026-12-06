import type { IAutoMovieMotionHumanSupportCarry } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { HumanFootRotation } from "./HumanFootRotation";
import { turned } from "./turned";

test("keeps the rotation without a carry and turns it by the carry's turn first otherwise", () => {
  const rotation = HumanFootRotation(10, 5);
  assert.equal(turned(rotation, undefined), rotation);
  const carry = { turn: HumanFootRotation(90, 0) } as IAutoMovieMotionHumanSupportCarry.ICarry;
  // A heading-only carry adds its heading to the foot's.
  assert.ok(qclose(turned(rotation, carry), HumanFootRotation(100, 5), 1e-12));
});
