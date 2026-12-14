import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";
import { turnEquineHeadReach } from "./turnEquineHeadReach";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

function bars(body: IAutoMovieQuaternion): IEquineHeadReachBars {
  const identity: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
  return { root: { x: 0, y: 1, z: 0 }, neck: identity, poll: { x: 0, y: 1.6, z: 0.4 }, head: identity, muzzle: 0.5, body };
}

/** The body-frame direction at a bearing from +Z toward +X and an elevation, radians. */
function direction(bearing: number, elevation: number): IAutoMovieVector3 {
  return { x: Math.cos(elevation) * Math.sin(bearing), y: Math.sin(elevation), z: Math.cos(elevation) * Math.cos(bearing) };
}

describe("turnEquineHeadReach", (): void => {
  test("points the bar's axis at the bearing and elevation in the resting body", (): void => {
    const current: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(60);
    for (const [bearing, elevation] of [[0.4, -0.2], [-1.1, 0.5], [0, 0]] as const) {
      const turn: IAutoMovieQuaternion = turnEquineHeadReach(bars(AutoMovieCoreQuaternion.identity()), current, bearing, elevation);
      const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(AutoMovieCoreQuaternion.multiply(turn, current), UP);
      assert.ok(vclose(axis, direction(bearing, elevation), 1e-12), `${bearing}, ${elevation}`);
    }
  });

  test("reads the bearing and elevation in the turned body's frame", (): void => {
    const body: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle(UP)(90);
    const current: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(body, AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90));
    const turn: IAutoMovieQuaternion = turnEquineHeadReach(bars(body), current, 0.3, 0.1);
    const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(AutoMovieCoreQuaternion.multiply(turn, current), UP);
    assert.ok(vclose(axis, AutoMovieCoreQuaternion.rotateVector(body, direction(0.3, 0.1)), 1e-12));
    assert.ok(Math.abs(AutoMovieCoreVector3.length(axis) - 1) < 1e-12);
  });
});
