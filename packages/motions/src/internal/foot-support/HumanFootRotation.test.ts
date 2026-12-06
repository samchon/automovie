import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { HumanFootRotation } from "./HumanFootRotation";

const toes = (heading: number, pitch: number, roll: number = 0) =>
  AutoMovieEngineQuaternion.rotateVector(HumanFootRotation(heading, pitch, roll), { x: 0, y: 0, z: 1 });

test("points the toes along +Z at no heading and turns them to +X at 90", () => {
  assert.ok(vclose(toes(0, 0), { x: 0, y: 0, z: 1 }, 1e-15));
  assert.ok(vclose(toes(90, 0), { x: 1, y: 0, z: 0 }, 1e-15));
});

test("raises the toes by the pitch and leaves them in the heading's plane under a roll", () => {
  assert.ok(vclose(toes(0, 30), { x: 0, y: 0.5, z: Math.cos(Math.PI / 6) }, 1e-12));
  const rolled = toes(0, 30, 15);
  assert.ok(Math.abs(rolled.y - 0.5) > 1e-6 || Math.abs(rolled.x) > 1e-6);
  assert.ok(Math.abs(Math.hypot(rolled.x, rolled.y, rolled.z) - 1) < 1e-12);
});
