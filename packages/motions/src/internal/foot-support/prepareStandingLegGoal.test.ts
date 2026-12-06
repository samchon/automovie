import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { humanFrameTurn } from "../reference-frames/humanFrameTurn";
import { prepareStandingLegGoal } from "./prepareStandingLegGoal";

const knee = { x: 0.1, y: -0.45, z: 0.05 };
const contact = { x: 0, y: -0.07, z: 0.1 };

test("plants the ankle and bends the knee a metre ahead of its rest point along the turned heading", () => {
  const root = { x: 1, y: 0.9, z: 2 };
  const ankle = { x: 1.1, y: 0.08, z: 2 };
  const goal = prepareStandingLegGoal(knee, contact, 30)(60)(root, ankle);
  assert.equal(goal.point, ankle);
  assert.equal(goal.planted, true);
  assert.deepEqual(goal.contact, contact);
  assert.ok(goal.rotation !== undefined && qclose(goal.rotation, humanFrameTurn(90), 1e-15));
  // At yaw 60 the knee's rest offset turns by 60, then the heading of 90 points the bend +X.
  const c: number = Math.cos(Math.PI / 3);
  const s: number = Math.sin(Math.PI / 3);
  assert.ok(
    vclose(
      goal.bend!,
      { x: 1 + knee.x * c + knee.z * s + 1, y: 0.9 + knee.y, z: 2 - knee.x * s + knee.z * c },
      1e-12,
    ),
  );
});

test("hands out fresh rotation and contact objects per goal", () => {
  const at = prepareStandingLegGoal(knee, contact, 0)(0);
  const root = { x: 0, y: 1, z: 0 };
  const a = at(root, root);
  const b = at(root, root);
  assert.notEqual(a.rotation, b.rotation);
  assert.notEqual(a.contact, contact);
});
