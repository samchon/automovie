import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_HAND_ALIGNMENT_PARALLEL } from "./HUMAN_HAND_ALIGNMENT_PARALLEL";
import { humanHandAlignmentBasis } from "./humanHandAlignmentBasis";

test("refuses a forward parallel to the normal and completes any other basis", () => {
  assert.throws(
    () => humanHandAlignmentBasis({ normal: { x: 1, y: 0, z: 0 }, forward: { x: 2, y: 0, z: 0 } }),
    { message: HUMAN_HAND_ALIGNMENT_PARALLEL },
  );
  // The identity basis: normal +x, forward +y.
  const q = humanHandAlignmentBasis({ normal: { x: 1, y: 0, z: 0 }, forward: { x: 0, y: 1, z: 0 } });
  assert.ok(Math.abs(Math.abs(q.w) - 1) < 1e-12);
});
