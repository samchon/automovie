import type {
  IAutoMoviePose,
  IAutoMoviePoseJointCodec,
  IAutoMoviePoseState,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareInertializePose } from "./prepareInertializePose";

const ZERO = { x: 0, y: 0, z: 0 } as const;

/** A rig whose joints turn about +X by their flexion, in degrees. */
function codec(ball: boolean): IAutoMoviePoseJointCodec.ICodec {
  return {
    rotation: (_bone, [flexion]): IAutoMovieQuaternion => {
      const half: number = (flexion * Math.PI) / 360;
      return { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) };
    },
    angles: (_bone, q) => [(360 / Math.PI) * Math.atan2(q.x, q.w), 0, 0],
    ball: () => ball,
  };
}

function neck(flexion: number, root: IAutoMoviePose["root"] = null): IAutoMoviePose {
  return { skeleton: "human", root, joints: [{ bone: "neck", flexion, abduction: 0, twist: 0 }] };
}

function state(pose: IAutoMoviePose): IAutoMoviePoseState {
  return { pose, velocity: { joints: [], spins: [], linear: ZERO, angular: ZERO } };
}

describe("prepareInertializePose", () => {
  test("decays a hinge's angle offset per angle onto the target", () => {
    // x = 10 at rest over T = 1: s^4 (50 - 40 s), so 1.875 at s = 1/2.
    const blend = prepareInertializePose(state(neck(10)), state(neck(0)), 1, false, codec(false));
    assert.equal(blend(0, neck(0)).joints[0]!.flexion, 10);
    assert.equal(blend(0.5, neck(2)).joints[0]!.flexion, 3.875);
    assert.equal(blend(1, neck(2)).joints[0]!.flexion, 2);
  });

  test("decays a ball joint's offset as a rotation", () => {
    // A 90° offset at rest: (1/16)(5 - 2) of it remains at s = 1/2.
    const blend = prepareInertializePose(state(neck(90)), state(neck(0)), 1, false, codec(true));
    assert.ok(Math.abs(blend(0.5, neck(0)).joints[0]!.flexion! - (3 / 16) * 90) <= 1e-9);
    assert.ok(Math.abs(blend(0, neck(0)).joints[0]!.flexion! - 90) <= 1e-9);
  });

  test("keeps an eased bone the target pose lacks, from its neutral angles", () => {
    const blend = prepareInertializePose(state(neck(10)), state(neck(0)), 1, false, codec(false));
    const pose = blend(0.5, { skeleton: "human", root: null, joints: [] });
    assert.deepEqual(pose.joints, [{ bone: "neck", flexion: 1.875, abduction: 0, twist: 0 }]);
  });

  test("decays the root translation and leaves an unset root at the identity", () => {
    const moved: IAutoMoviePose["root"] = {
      translation: { x: 1, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const blend = prepareInertializePose(state(neck(0, moved)), state(neck(0)), 1, false, codec(false));
    assert.deepEqual(blend(0, neck(0)).root, {
      translation: { x: 1, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
    assert.deepEqual(blend(1, neck(0)).root!.translation, { x: 0, y: 0, z: 0 });
  });
});
