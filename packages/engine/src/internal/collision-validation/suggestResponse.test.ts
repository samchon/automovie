import type { IAutoMovieCollisionActor, IAutoMovieVector3 } from "@automovie/interface";

import { staticActor } from "../../../../../tooling/test-runner/src/support/engine/staticActor";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import type { IPenetration } from "./IPenetration";
import { suggestResponse } from "./suggestResponse";

const actor = (node: string, mass: number): IAutoMovieCollisionActor =>
  staticActor({
    node,
    a: { x: 0, y: 0, z: 0 },
    b: { x: 1, y: 0, z: 0 },
    radius: 0.2,
    body: { mass, centerOfMass: null, restitution: 0 },
  });
const at = (y: number): IAutoMovieVector3[] => {
  const pose: IAutoMovieVector3[] = [];
  pose[BONE_INDEX.hips] = { x: 0, y, z: 0 };
  return pose;
};
const penetration = (depth: number, pointB: IAutoMovieVector3): IPenetration => ({
  frame: 1,
  time: 1,
  from: "hips",
  otherFrom: "hips",
  depth,
  pointA: { x: 0, y: 0, z: 0 },
  pointB,
});

describe("suggestResponse", (): void => {
  test("resolves the deepest penetration with finite-difference velocities", (): void => {
    // A's hips rise 0.1 m between frames at 1 Hz; B is still. Along +Y the
    // perfectly inelastic impulse is 2 * 3 / 5 * 0.1 = 0.12.
    const response = suggestResponse(
      { a: actor("A", 2), b: actor("B", 3) },
      [penetration(0.01, { x: 0, y: -1, z: 0 }), penetration(0.3, { x: 0, y: 1, z: 0 })],
      1,
      [at(0), at(0.1)],
      [at(0.3), at(0.3)],
      5,
    );
    assert.ok(vclose(response.impact.impulse, { x: 0, y: 0.12, z: 0 }));
  });

  test("falls back to +Y when the witness points coincide", (): void => {
    const response = suggestResponse(
      { a: actor("A", 2), b: actor("B", 3) },
      [penetration(0.3, { x: 0, y: 0, z: 0 })],
      1,
      [at(0), at(0.1)],
      [at(0), at(0)],
      5,
    );
    assert.ok(vclose(response.impact.impulse, { x: 0, y: 0.12, z: 0 }));
  });
});
