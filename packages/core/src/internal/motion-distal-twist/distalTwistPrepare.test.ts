import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieJointAxes } from "@automovie/interface";

import { distalTwistPrepare } from "./distalTwistPrepare";

const RIGHT_HANDED: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};

describe("distalTwistPrepare", (): void => {
  test("rotates effector flexion/abduction axes by rest and computes handed clinical-zero twist trig", (): void => {
    // Quarter turn about +Z maps flexion (1,0,0) -> (0,1,0) and abduction (0,1,0) -> (-1,0,0).
    // With clinical zero mapped to +30° rig angle on a right-handed basis (handed = +1): phi = pi / 6.
    const quarterZ = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const prepared = distalTwistPrepare({
      effectorRest: quarterZ,
      effectorBasis: RIGHT_HANDED,
      effectorFrame: { twist: { sign: 1, neutral: -30 } },
    });

    const flex = prepared.flexion();
    const abd = prepared.abduction();
    assert.ok(Math.abs(flex.x) <= 1e-15 && Math.abs(flex.y - 1) <= 1e-15 && Math.abs(flex.z) <= 1e-15);
    assert.ok(Math.abs(abd.x + 1) <= 1e-15 && Math.abs(abd.y) <= 1e-15 && Math.abs(abd.z) <= 1e-15);

    const zero = prepared.zero();
    assert.ok(Math.abs(zero.cosine - Math.cos(Math.PI / 6)) <= 1e-15);
    assert.ok(Math.abs(zero.sine - 0.5) <= 1e-15);

    // Reversing twist flips handedness from +1 to -1, negating sine while keeping cosine.
    const leftHanded = distalTwistPrepare({
      effectorRest: quarterZ,
      effectorBasis: { ...RIGHT_HANDED, twist: { x: 0, y: 0, z: -1 } },
      effectorFrame: { twist: { sign: 1, neutral: -30 } },
    });
    assert.ok(Math.abs(leftHanded.zero().sine + 0.5) <= 1e-15);
  });
});
