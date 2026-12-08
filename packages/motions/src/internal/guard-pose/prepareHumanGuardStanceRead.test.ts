import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { prepareHumanGuardStanceRead } from "./prepareHumanGuardStanceRead";

describe("prepareHumanGuardStanceRead", () => {
  test("interpolates root, heading, and head/neck turn by minimum jerk and bounces sinusoidally after forming", () => {
    const entry: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 1.0, z: 0 },
      yaw: 10,
      pitch: 0,
      roll: 0,
      joints: { neck: [2, 0, 0], head: [0, 0, 0] },
      limbs: {},
    };
    const read = prepareHumanGuardStanceRead({
      entry,
      start: 0.2,
      end: 1.2,
      centre: { x: 1, y: 0, z: 2 },
      height: 0.88, // sink = 0.12 m
      turn: -30,
      facing: 15,
      form: { length: 1.2, turn: 30, knee: 32, tuck: 12, bounce: 1 / 3, rate: 2 },
      bounce: true,
    });

    // At and before start: exact entry posture.
    const atStart = read(0.2);
    assert.ok(nclose(atStart.root.y, 1.0, 1e-12));
    assert.ok(nclose(atStart.yaw, 10, 1e-12));
    assert.deepEqual(atStart.joints.neck, [2, 0, 0]);

    // At midpoint u = 0.5: minimum jerk share = 10/8 - 15/16 + 6/32 = 0.5.
    const mid = read(0.7);
    assert.ok(nclose(mid.root.x, 0.5, 1e-12));
    assert.ok(nclose(mid.root.y, 0.94, 1e-12));
    assert.ok(nclose(mid.root.z, 1.0, 1e-12));
    assert.ok(nclose(mid.yaw, -5, 1e-12));
    assert.ok(nclose(mid.joints.neck![0], 7, 1e-12));
    assert.ok(nclose(mid.joints.neck![2], 7.5, 1e-12));
    assert.ok(nclose(mid.joints.head![2], 7.5, 1e-12));

    // At end (t = 1.2): settled stance with zero bounce yet.
    const atEnd = read(1.2);
    assert.ok(nclose(atEnd.root.y, 0.88, 1e-12));
    assert.ok(nclose(atEnd.yaw, -20, 1e-12));
    assert.ok(nclose(atEnd.joints.neck![0], 12, 1e-12));

    // Half-cycle after end (rate = 2 Hz -> 0.25 s): cos(pi) = -1 -> full bounce = (1/3) * 0.12 = 0.04 m down.
    const trough = read(1.45);
    assert.ok(nclose(trough.root.y, 0.88 - 0.12 / 3, 1e-12));
    // Full cycle after end (0.5 s): cos(2*pi) = 1 -> back at 0.88 m.
    const crest = read(1.7);
    assert.ok(nclose(crest.root.y, 0.88, 1e-12));
  });
});
