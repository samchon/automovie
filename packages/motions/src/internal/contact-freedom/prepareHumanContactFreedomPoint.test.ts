import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedomRing,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareHumanContactFreedomPoint } from "./prepareHumanContactFreedomPoint";

const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const site: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const aboutZ: (degrees: number) => IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(Z);
const aboutX: (degrees: number) => IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const ring: IAutoMovieMotionContactFreedomRing = {
  type: "ring",
  axis: Z,
  inward: { x: 0, y: -1, z: 0 },
  radius: 0.25,
};

/** The point a 0.25 m ring centred 0.25 m below the site reaches after a turn about +Z. */
function rim(degrees: number): IAutoMovieVector3 {
  const radians: number = (degrees * Math.PI) / 180;
  return { x: -0.25 * Math.sin(radians), y: 0.25 * (Math.cos(radians) - 1), z: 0 };
}

/** Assert two points within 1e-12 m. */
function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) < 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

describe("prepareHumanContactFreedomPoint", () => {
  test("slides a ring's contact round its centre by the hand's turn, within the arc", () => {
    const free = prepareHumanContactFreedomPoint(site, identity, ring);
    const bounded = prepareHumanContactFreedomPoint(site, identity, { ...ring, arc: { from: -12, to: 20 } });
    for (const [turn, clamped] of [
      [30, 20],
      [-40, -12],
      [10, 10],
    ] as const) {
      near(free(site, aboutZ(turn)), rim(turn));
      near(bounded(site, aboutZ(turn)), rim(clamped));
    }
  });

  test("holds a ring's contact under a roll about its rim", () => {
    near(prepareHumanContactFreedomPoint(site, identity, ring)(site, aboutX(25)), site);
  });

  test("holds the site for a cone, a fixed frame, no freedom or no asked rotation", () => {
    const hand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(aboutX(40), aboutZ(50));
    const pad: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
    for (const read of [
      prepareHumanContactFreedomPoint(site, identity, { type: "cone", axis: Z, from: 20, to: 60 }),
      prepareHumanContactFreedomPoint(site, identity, { type: "fixed" }),
      prepareHumanContactFreedomPoint(site, identity, undefined),
      prepareHumanContactFreedomPoint(site, undefined, ring),
    ])
      assert.equal(read(pad, hand), site);
  });
});
