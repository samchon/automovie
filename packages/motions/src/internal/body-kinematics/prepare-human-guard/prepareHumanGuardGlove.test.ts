import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareHumanGuardGlove } from "./prepareHumanGuardGlove";

test("sets the wrist back from the glove point toward the elbow by the socket's reach, bending at the elbow", () => {
  const glove = prepareHumanGuardGlove({ x: 0, y: 0.06, z: 0.08 });
  const elbow = { x: 0, y: 1.2, z: 0 };
  const goal = glove({ x: 0, y: 1.2, z: 0.4 }, elbow);
  assert.ok(vclose(goal.point, { x: 0, y: 1.2, z: 0.3 }, 1e-12));
  assert.equal(goal.bend, elbow);
});
