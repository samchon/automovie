import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareWardrobeHandPath } from "./prepareWardrobeHandPath";

/** A quarter turn about +Z. */
const QUARTER: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
const FROM: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const TO: IAutoMovieRigidTransform = {
  position: { x: 1, y: 2, z: -4 },
  rotation: QUARTER,
};

describe("prepareWardrobeHandPath", () => {
  test("carries position and turn by one minimum-jerk progress", () => {
    const path: ReturnType<typeof prepareWardrobeHandPath> =
      prepareWardrobeHandPath(FROM, TO);
    // s(u) = 10u^3 - 15u^4 + 6u^5 (Flash and Hogan 1985): exact at these
    // dyadic ratios. The turn about +Z by s * 90 degrees has the quaternion
    // (0, 0, sin(s * pi / 4), cos(s * pi / 4)).
    for (const [ratio, share] of [
      [0.25, 53 / 512],
      [0.5, 1 / 2],
      [0.75, 459 / 512],
    ] as const) {
      const { position, rotation }: IAutoMovieRigidTransform = path(ratio);
      assert.deepStrictEqual(position, scaled(TO.position, share));
      near(rotation, {
        x: 0,
        y: 0,
        z: Math.sin((share * Math.PI) / 4),
        w: Math.cos((share * Math.PI) / 4),
      });
    }
  });

  test("holds each key outside the ratio's unit interval", () => {
    const path: ReturnType<typeof prepareWardrobeHandPath> =
      prepareWardrobeHandPath(FROM, TO);

    for (const ratio of [-1, 0]) {
      assert.deepStrictEqual(path(ratio).position, FROM.position);
      near(path(ratio).rotation, FROM.rotation);
    }
    for (const ratio of [1, 2]) {
      assert.deepStrictEqual(path(ratio).position, TO.position);
      near(path(ratio).rotation, QUARTER);
    }
  });

  test("gives repeated and out-of-order reads the same frames", () => {
    const path: ReturnType<typeof prepareWardrobeHandPath> =
      prepareWardrobeHandPath(FROM, TO);
    const ratios: readonly number[] = [0, 0.1, 0.25, 0.5, 0.9, 1];
    const forward: IAutoMovieRigidTransform[] = ratios.map(path);
    const backward: IAutoMovieRigidTransform[] = [...ratios].reverse().map(path).reverse();
    // A read is the caller's own frame.
    forward[2]!.position.x = Number.NaN;

    assert.deepStrictEqual(path(0.25), backward[2]);
    assert.deepStrictEqual(forward.slice(3), backward.slice(3));
  });
});

function scaled(vector: IAutoMovieVector3, share: number): IAutoMovieVector3 {
  return { x: vector.x * share, y: vector.y * share, z: vector.z * share };
}

function near(actual: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void {
  for (const axis of ["x", "y", "z", "w"] as const)
    assert.ok(
      Math.abs(actual[axis] - expected[axis]) <= 1e-12,
      `${axis}: ${actual[axis]} against ${expected[axis]}`,
    );
}
