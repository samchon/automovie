import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanPostureHeading } from "./humanPostureHeading";

test("composes the yaw about up, then the pitch about left, then the roll about forward", () => {
  const q = humanPostureHeading({ yaw: 90, pitch: 0, roll: 0 });
  const forward = AutoMovieEngineQuaternion.rotateVector(q, { x: 0, y: 0, z: 1 });
  assert.ok(Math.abs(forward.x - 1) < 1e-12 && Math.abs(forward.z) < 1e-12);
  const pitched = AutoMovieEngineQuaternion.rotateVector(humanPostureHeading({ yaw: 0, pitch: 30, roll: 0 }), { x: 0, y: 0, z: 1 });
  assert.ok(Math.abs(pitched.y + 0.5) < 1e-12 && Math.abs(pitched.z - Math.sqrt(3) / 2) < 1e-12);
  // The roll turns about the already pitched forward axis, so that axis stays put.
  const both = humanPostureHeading({ yaw: 0, pitch: 30, roll: 70 });
  const kept = AutoMovieEngineQuaternion.rotateVector(both, { x: 0, y: 0, z: 1 });
  assert.ok(Math.abs(kept.y - pitched.y) < 1e-12 && Math.abs(kept.z - pitched.z) < 1e-12);
});

test("returns a unit quaternion", () => {
  const q = humanPostureHeading({ yaw: 33, pitch: -12, roll: 81 });
  assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) < 1e-15);
});
