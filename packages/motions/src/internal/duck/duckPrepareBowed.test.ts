import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { BOWED } from "./BOWED";
import { duckPrepareBowed } from "./duckPrepareBowed";
import { flexion } from "./flexion";

describe("duckPrepareBowed", () => {
  const posture = {
    root: { x: 1, y: 0, z: 2 },
    joints: { spine: [5, 1, 0], neck: [2, 0, 3], leftUpperArm: [30, 10, 0] },
  } as unknown as IAutoMovieMotionHumanPosture;

  test("keeps every bowing joint's angles at no share, a missing joint neutral", () => {
    const bowed: IAutoMovieMotionHumanPosture = duckPrepareBowed(posture)(0);
    assert.deepEqual(bowed.joints.spine, [5, 1, 0]);
    assert.deepEqual(bowed.joints.neck, [2, 0, 3]);
    assert.deepEqual(bowed.joints.chest, [0, 0, 0]);
  });

  test("flexes every bowing joint to its range's end at the whole share", () => {
    const bowed: IAutoMovieMotionHumanPosture = duckPrepareBowed(posture)(1);
    for (const { bone, angles } of BOWED) assert.equal(angles(bowed)![0], Math.max(flexion(bone), angles(posture)?.[0] ?? 0));
    assert.deepEqual(bowed.joints.spine!.slice(1), [1, 0]);
  });

  test("leaves the root and the joints it does not bow", () => {
    const bowed: IAutoMovieMotionHumanPosture = duckPrepareBowed(posture)(0.6);
    assert.equal(bowed.root, posture.root);
    assert.deepEqual(bowed.joints.leftUpperArm, [30, 10, 0]);
  });
});
