import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareHumanFootOffsetArticulated } from "./prepareHumanFootOffsetArticulated";

const joint = { x: 0.01, y: 0.02, z: 0.15 };
const offset = prepareHumanFootOffsetArticulated(joint, { x: 0, y: 0, z: 0.05 });

test("adds the point to the toe joint unbent at no toe angle", () => {
  assert.ok(vclose(offset(0), { x: 0.01, y: 0.02, z: 0.2 }, 1e-15));
});

test("swings the point about the joint's lateral axis, up for a positive angle, on its circle", () => {
  const raised = offset(30);
  assert.ok(vclose(raised, { x: 0.01, y: 0.02 + 0.05 * Math.sin(Math.PI / 6), z: 0.15 + 0.05 * Math.cos(Math.PI / 6) }, 1e-12));
});
