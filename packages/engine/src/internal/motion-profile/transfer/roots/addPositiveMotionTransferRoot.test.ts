import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { addPositiveMotionTransferRoot } from "./addPositiveMotionTransferRoot";

describe("addPositiveMotionTransferRoot", () => {
  test("keeps zero and positive roots and drops negative ones, as Ruckig's add_root guard", () => {
    const roots: number[] = [];
    for (const root of [2, -1, 0, -1e-300, 5e-324]) addPositiveMotionTransferRoot(roots, root);
    assert.deepEqual(roots, [2, 0, 5e-324]);
  });

  test("drops an imaginary root that arrives as NaN", () => {
    const roots: number[] = [];
    addPositiveMotionTransferRoot(roots, NaN);
    assert.deepEqual(roots, []);
  });
});
