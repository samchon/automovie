import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { angle } from "./angle";

const goal = (rotation: { x: number; y: number; z: number; w: number }) => ({ point: { x: 0, y: 0, z: 0 }, bend: { x: 0, y: 0, z: 1 }, rotation });

test("reads zero when the reached rotation is the asked one and the tilt between their up axes otherwise", () => {
  const asked = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(35);
  assert.ok(angle(asked, goal(asked)) < 1e-6);
  const tilted = AutoMovieEngineQuaternion.multiply(AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(25), asked);
  assert.ok(Math.abs(angle(tilted, goal(asked)) - 25) < 1e-9);
});

test("ignores a twist about the asked up axis", () => {
  const asked = { x: 0, y: 0, z: 0, w: 1 };
  const twisted = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(80);
  assert.ok(angle(twisted, goal(asked)) < 1e-6);
});
