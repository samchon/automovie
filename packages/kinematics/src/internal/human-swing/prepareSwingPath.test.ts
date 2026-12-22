import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { ISwingClock } from "./ISwingClock";
import { prepareSwingPath } from "./prepareSwingPath";

const GRAVITY: number = 9.80665;
const PIVOT: Vector = { x: 0.2, y: 2.5, z: -0.3 };
/** A body that faces +Z and hangs straight down from the bar, its mass centre 0.9 m below it. */
const HANGING: ISwingClock = {
  entry: { position: V.add(PIVOT, { x: 0, y: -1, z: 0 }), rotation: Q.identity() }, joints: [],
  pivot: PIVOT, axis: { x: -1, y: 0, z: 0 }, bearing: 0, rate: 0, centre: { x: 0, y: 0.1, z: 0 }, length: 1.1,
  free: { angle: 40 * Q.DEG2RAD, rate: 0 }, drawn: true, seconds: 0,
};

describe("prepareSwingPath", () => {
  const at = prepareSwingPath(HANGING, 1, 2);
  /** Angle of the root from straight below the bar, positive ahead of it. */
  const angle = (second: number, left: boolean = false): number => {
    const { root } = at(second, left);
    return Math.atan2(root.position.z - PIVOT.z, PIVOT.y - root.position.y);
  };

  it("draws the hanging body to its turning point and lets it go there without a jump", () => {
    assert.ok(V.distance(at(1, false).root.position, HANGING.entry.position) < 1e-12);
    for (const left of [true, false]) {
      assert.ok(Math.abs(angle(2, left) - 40 * Q.DEG2RAD) < 1e-12);
      assert.ok(V.length(at(2, left).velocity) < 1e-12);
    }
  });

  it("stays on the bar and tells the velocity that its own path has", () => {
    for (const second of [1.4, 2.3, 2.9, 3.6]) {
      const { root, velocity, spin } = at(second, false);
      assert.ok(Math.abs(V.distance(root.position, PIVOT) - 1) < 1e-12);
      const step: number = 1e-5;
      const moved: Vector = V.scale(V.subtract(at(second + step, false).root.position, at(second - step, false).root.position), 1 / (2 * step));
      assert.ok(V.distance(moved, velocity) < 1e-8, `${second}`);
      assert.ok(Math.abs(V.dot(spin, HANGING.axis) - (angle(second + step) - angle(second - step)) / (2 * step)) < 1e-8);
    }
  });

  it("swings with the energy it was let go with", () => {
    const height: number = -Math.cos(40 * Q.DEG2RAD) * GRAVITY / HANGING.length;
    let behind: number = 0;
    for (let second: number = 2; second < 6; second += 0.05) {
      const turned: number = angle(second);
      const energy: number = V.dot(at(second, false).spin, HANGING.axis) ** 2 / 2 - Math.cos(turned) * GRAVITY / HANGING.length;
      assert.ok(Math.abs(energy - height) < 1e-10, `${second}`);
      behind = Math.min(behind, turned);
    }
    // It turns back as far behind the bar as it was let go ahead of it.
    assert.ok(behind < -39.5 * Q.DEG2RAD && behind >= -40 * Q.DEG2RAD - 1e-12);
  });
});
