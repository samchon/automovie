import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSoftBodyContactProjection } from "./prepareSoftBodyContactProjection";

const prepare = prepareSoftBodyContactProjection([
  { kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: 0 },
  { kind: "sphere", id: "ball", center: { x: 5, y: 0, z: 0 }, radius: 1 },
  {
    kind: "body-capsule",
    id: "arm",
    actor: "hero",
    capsule: { from: "leftUpperArm", to: "leftLowerArm", radius: 0.1 },
  },
]);

test("adds one contact for each static collider that moves the particle", () => {
  const project = prepare(null);
  const predicted: Float64Array = Float64Array.from([5, -0.5, 0, 9, 9, 9]);
  // The floor lifts the particle to y = 0; the ball then pushes it to y = 1.
  assert.equal(project(predicted, 0, 3), 5);
  assert.deepEqual(Array.from(predicted), [5, 1, 0, 9, 9, 9]);
  assert.equal(project(predicted, 1, 0), 0);
});

test("projects resolved capsules after the static colliders", () => {
  const project = prepare([
    {
      id: "arm",
      from: { x: -1, y: 0.25, z: 0 },
      to: { x: 1, y: 0.25, z: 0 },
      radius: 0.5,
    },
  ]);
  const predicted: Float64Array = Float64Array.from([0, -1, 0]);
  // The floor lifts it to y = 0, inside the capsule; the capsule pushes it
  // half a metre below its axis.
  assert.equal(project(predicted, 0, 0), 2);
  assert.deepEqual(Array.from(predicted), [0, -0.25, 0]);
});
