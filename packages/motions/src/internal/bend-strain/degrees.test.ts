import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { degrees } from "./degrees";

test("reads rest as no angle and a quarter turn as ninety degrees at any length", (): void => {
  assert.equal(degrees({ x: 0, y: 0, z: 0, w: 1 }), 0);
  const half: number = Math.SQRT1_2;
  assert.ok(Math.abs(degrees({ x: 0, y: 3 * half, z: 0, w: 3 * half }) - 90) < 1e-12);
  assert.ok(Math.abs(degrees({ x: 0, y: -half, z: 0, w: -half }) - 90) < 1e-12);
});

test("equals the angle of the normalized rotation from identity, bit for bit", (): void => {
  const rotations: readonly IAutoMovieQuaternion[] = [
    { x: 0.1, y: -0.4, z: 0.3, w: 0.8 },
    { x: -2, y: 1, z: 0.5, w: -0.25 },
    { x: 1e-8, y: 0, z: 0, w: 1 },
    { x: 0.7, y: 0.7, z: 0.1, w: 0.05 },
  ];
  for (const q of rotations)
    assert.equal(
      degrees(q),
      (AutoMovieEngineQuaternion.angle(
        AutoMovieEngineQuaternion.normalize(q),
        AutoMovieEngineQuaternion.identity(),
      ) *
        180) /
        Math.PI,
    );
});
