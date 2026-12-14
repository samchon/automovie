import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { prepareDeadTransform } from "./prepareDeadTransform";

const ZERO = { x: 0, y: 0, z: 0 } as const;
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("prepareDeadTransform", () => {
  const source = {
    transform: { position: ZERO, rotation: IDENTITY },
    velocity: { x: 1, y: 0, z: 0 },
    angularVelocity: ZERO,
    acceleration: ZERO,
  };
  const frame: IAutoMovieRigidTransform = { position: { x: 4, y: 0, z: 0 }, rotation: IDENTITY };

  test("extrapolates the cut and fades to the incoming frame by smoothstep", () => {
    // An endless halflife extrapolates t seconds; at t = 1 of 2 the fade is
    // 1/2, so the position is halfway from (1, 0, 0) to (4, 0, 0).
    const blend = prepareDeadTransform({ source, duration: 2, halflife: Infinity });
    assert.deepEqual(blend(1, frame).position, { x: 2.5, y: 0, z: 0 });
    // A 1 s halflife carries (1 - 2^-1) / ln 2 seconds of velocity by then.
    const damped = prepareDeadTransform({ source, duration: 2, halflife: 1 })(1, frame);
    assert.ok(Math.abs(damped.position.x - (0.5 / Math.LN2 + 4) / 2) <= 1e-12);
  });

  test("leaves the cut with its linear and angular velocity and rereads the same sample after a rewind", () => {
    const blend = prepareDeadTransform({
      source: { ...source, velocity: { x: 2, y: 0, z: 0 }, angularVelocity: { x: 0, y: 0, z: 1 } },
      duration: 2,
      halflife: 1,
    });
    const dt: number = 1e-6;
    const after: IAutoMovieRigidTransform = blend(dt, frame);
    assert.ok(Math.abs(after.position.x / dt - 2) <= 1e-5, `${after.position.x / dt}`);
    // A small turn about +Z at 1 rad/s has quaternion z = dt / 2.
    assert.ok(Math.abs((2 * after.rotation.z) / dt - 1) <= 1e-5, `${(2 * after.rotation.z) / dt}`);
    // At one halflife the decaying 2 m/s has carried 1 / ln 2 m; smoothstep 1/2
    // then averages that with the incoming x = 4.
    const midpoint: number = 2 + 0.5 / Math.LN2;
    assert.ok(Math.abs(blend(1, frame).position.x - midpoint) <= 1e-12);
    assert.ok(Math.abs(blend(2, frame).position.x - 4) <= 1e-12);
    assert.ok(Math.abs(blend(1, frame).position.x - midpoint) <= 1e-12);
  });

  test("shows the cut frame up to the cut and the incoming frame from the fade's end", () => {
    const blend = prepareDeadTransform({ source, duration: 2, halflife: 1 });
    assert.equal(blend(0, frame), source.transform);
    assert.equal(blend(-1, frame), source.transform);
    assert.equal(blend(2, frame), frame);
  });
});
