import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import type { Endpoint } from "./Endpoint";
import { prepareCarried } from "./prepareCarried";

const yaw = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
const carrierFrame = { position: { x: 1, y: 0.5, z: 0 }, rotation: yaw(30) };
const shape = { origin: { x: 1, y: 0.8, z: 1 }, rotation: yaw(45) } as Endpoint;
const carrier = { propFrame: carrierFrame } as Endpoint;
const carried = prepareCarried(shape, carrier);

test("keeps the rectangle where it is while the carrier stays in its prop frame", () => {
  const at = carried(carrierFrame);
  assert.ok(vclose(at.origin, shape.origin, 1e-12));
  assert.ok(qclose(at.rotation, shape.rotation, 1e-12));
});

test("moves the rectangle rigidly with the carrier: translated with it, turned about its origin", () => {
  const moved = carried({ position: { x: 3, y: 0.5, z: -1 }, rotation: carrierFrame.rotation });
  assert.ok(vclose(moved.origin, { x: 3, y: 0.8, z: 0 }, 1e-12));
  const turned = carried({ position: carrierFrame.position, rotation: yaw(120) });
  // A quarter turn about +Y carries the offset (0, 0.3, 1) to (1, 0.3, 0).
  assert.ok(vclose(turned.origin, { x: 2, y: 0.8, z: 0 }, 1e-12));
  assert.ok(qclose(turned.rotation, yaw(135), 1e-12));
});
