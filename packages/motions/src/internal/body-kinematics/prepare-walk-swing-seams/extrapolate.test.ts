import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { extrapolate } from "./extrapolate";

const yaw = (degrees: number) => AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(degrees);

test("continues positions, toe angle and turn by one more equal step", () => {
  const previous = { ankle: { x: 0, y: 0.1, z: 0 }, knee: { x: 0, y: 0.5, z: 0 }, rotation: yaw(10), toes: 5 };
  const last = { ankle: { x: 0.2, y: 0.1, z: 0.1 }, knee: { x: 0.1, y: 0.5, z: 0 }, rotation: yaw(25), toes: 9 };
  const next = extrapolate(last, previous);
  assert.deepEqual([next.ankle, next.knee, next.toes], [{ x: 0.4, y: 0.1, z: 0.2 }, { x: 0.2, y: 0.5, z: 0 }, 13]);
  const expected = yaw(40);
  assert.ok(Math.abs(Math.abs(AutoMovieEngineQuaternion.dot(next.rotation, expected)) - 1) < 1e-12);
});
