import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathLifted } from "./humanHeadMathLifted";

test("Lifted head section point mirrors only its lateral coordinate", () => {
  assert.deepEqual(humanHeadMathLifted([12, 30], 150, 1), [12, 150, 30]);
  assert.deepEqual(humanHeadMathLifted([12, 30], 150, -1), [12, 150, -30]);
});
