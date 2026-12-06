import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareHumanLegPhraseBetween } from "./prepareHumanLegPhraseBetween";

const yaw = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
const between = prepareHumanLegPhraseBetween(
  { ankle: { x: 0, y: 0.08, z: 0 }, rotation: yaw(0) },
  { ankle: { x: 0.4, y: 0.08, z: 0.2 }, rotation: yaw(60) },
);

test("moves the ankle straight and turns the foot by slerp between the placements", () => {
  const half = between(0.5);
  assert.ok(vclose(half.ankle, { x: 0.2, y: 0.08, z: 0.1 }, 1e-15));
  assert.ok(qclose(half.rotation, yaw(30), 1e-12));
});

test("extends the ankle past the ends but holds the end turns", () => {
  const over = between(1.5);
  assert.ok(vclose(over.ankle, { x: 0.6, y: 0.08, z: 0.3 }, 1e-12));
  assert.ok(qclose(over.rotation, yaw(60), 1e-12));
  assert.ok(qclose(between(-1).rotation, yaw(0), 1e-12));
});
