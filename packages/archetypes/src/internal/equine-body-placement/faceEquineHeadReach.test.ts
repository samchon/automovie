import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";
import { faceEquineHeadReach } from "./faceEquineHeadReach";

describe("faceEquineHeadReach", (): void => {
  // A quarter turn about +X carries the bar's +Y forward onto +Z.
  const forward: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
  const bars = (body: IAutoMovieQuaternion): IEquineHeadReachBars => ({
    root: { x: 0, y: 1.5, z: 0.5 },
    neck: AutoMovieCoreQuaternion.multiply(body, forward),
    poll: { x: 0, y: 1.5, z: 1.2 },
    head: AutoMovieCoreQuaternion.multiply(body, forward),
    muzzle: 0.5,
    body,
  });
  /** The horizontal heading of a direction, radians from +Z toward +X. */
  const heading = (vector: IAutoMovieVector3): number => Math.atan2(vector.x, vector.z);

  test("turns the neck about the vertical toward the target, the head sharing it", (): void => {
    const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const reach = bars(identity);
    // A target 45 degrees to the left of straight ahead.
    const turn = faceEquineHeadReach(reach, { x: 1, y: 1.5, z: 1.5 });
    assert.deepEqual(turn.head, turn.neck);
    const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(turn.neck, AutoMovieCoreQuaternion.rotateVector(reach.neck, { x: 0, y: 1, z: 0 }));
    assert.ok(Math.abs(heading(axis) - Math.PI / 4) <= 1e-12);
  });

  test("turns about the body's own vertical", (): void => {
    const body: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const reach = bars(body);
    // Straight ahead of a body turned a quarter: the neck already faces it, so no turn.
    const ahead: IAutoMovieVector3 = AutoMovieCoreVector3.add(reach.root, AutoMovieCoreQuaternion.rotateVector(body, { x: 0, y: 0, z: 2 }));
    const turn = faceEquineHeadReach(reach, ahead);
    assert.ok(Math.abs(Math.abs(turn.neck.w) - 1) <= 1e-12);
  });
});
