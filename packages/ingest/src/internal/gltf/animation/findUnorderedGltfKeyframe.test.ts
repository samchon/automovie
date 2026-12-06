import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { findUnorderedGltfKeyframe } from "./findUnorderedGltfKeyframe";

test("returns the earliest order violation for the parser's own diagnostic", () => {
  assert.equal(findUnorderedGltfKeyframe([-0, 0.5, 3]), -1);
  assert.equal(findUnorderedGltfKeyframe([-0.25, 0.5, 3]), 0);
  assert.equal(findUnorderedGltfKeyframe([0, 1, 1, 0.5]), 2);
});
