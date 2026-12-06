import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedomCone,
  IAutoMovieMotionContactFreedomRing,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareHumanContactFreedomHeld } from "./prepareHumanContactFreedomHeld";

const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const aboutX: (degrees: number) => IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(X);
const aboutY: (degrees: number) => IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(Y);
const aboutZ: (degrees: number) => IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(Z);

/** Assert two rotations equal up to sign within the tolerance. */
function same(actual: IAutoMovieQuaternion, expected: IAutoMovieQuaternion, tolerance: number): void {
  const dot: number =
    actual.x * expected.x + actual.y * expected.y + actual.z * expected.z + actual.w * expected.w;
  assert.ok(1 - Math.abs(dot) < tolerance, `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

describe("prepareHumanContactFreedomHeld", () => {
  test("holds the asked rotation for no freedom and a fixed one", () => {
    const asked: IAutoMovieQuaternion = aboutY(15);
    for (const freedom of [undefined, { type: "fixed" } as const])
      assert.deepEqual(prepareHumanContactFreedomHeld(freedom)(asked, aboutX(40)), asked);
  });

  test("lets a ring turn freely about its axis within its arc and roll freely about its rim", () => {
    const ring: IAutoMovieMotionContactFreedomRing = { type: "ring", axis: Z, inward: { x: 0, y: -1, z: 0 }, radius: 0.19 };
    const free = prepareHumanContactFreedomHeld(ring);
    const bounded = prepareHumanContactFreedomHeld({ ...ring, arc: { from: -12, to: 20 } });
    for (const [turn, clamped] of [
      [30, 20],
      [10, 10],
      [-40, -12],
    ] as const) {
      same(free(identity, aboutZ(turn)), aboutZ(turn), 1e-15);
      same(bounded(identity, aboutZ(turn)), aboutZ(clamped), 1e-15);
    }
    same(free(identity, aboutX(25)), aboutX(25), 1e-15);
  });

  test("keeps a cone's slope within its bounds and its turn about the line free", () => {
    const cone: IAutoMovieMotionContactFreedomCone = { type: "cone", axis: Z, from: 20, to: 60 };
    const held = prepareHumanContactFreedomHeld(cone);
    for (const [slope, kept] of [
      [40, 40],
      [70, 60],
      [10, 20],
    ] as const)
      same(held(identity, aboutX(slope)), aboutX(kept), 1e-12);
    const twisted: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(aboutX(40), aboutZ(50));
    same(held(identity, twisted), twisted, 1e-12);
  });

  test("pushes a hand on a cone's line to the least slope along a fixed direction", () => {
    same(
      prepareHumanContactFreedomHeld({ type: "cone", axis: Z, from: 20, to: 60 })(identity, identity),
      aboutY(20),
      1e-15,
    );
  });
});
