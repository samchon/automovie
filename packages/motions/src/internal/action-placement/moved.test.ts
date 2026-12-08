import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { moved } from "./moved";

describe("moved", () => {
  const postureTrack: IAutoMovieMotionHumanPreparedPosture = {
    type: "posture",
    name: "base",
    slot: 0,
    over: false,
    channels: [],
    driven: [],
    start: 0,
    end: 1,
    read: () => ({
      root: { x: 0, y: 1, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    }),
  };

  function motionWith(tracks: IAutoMovieMotionHumanPrepared["tracks"]): IAutoMovieMotionHumanPrepared {
    return {
      ...prepareHumanPart({ tracks }),
      end: 1,
      interrupts: {},
    };
  }

  test("returns false when only the posture track or upper-limb/head tracks are present", () => {
    const headTrack = prepareHumanJointTrack({
      bone: "head",
      blend: "replace",
      start: 0,
      end: 1,
      angles: [{ type: "stop", time: 0, value: { x: 0, y: 0, z: 0 } }],
    });
    const armTrack = prepareHumanJointTrack({
      bone: "rightUpperArm",
      blend: "replace",
      start: 0,
      end: 1,
      angles: [{ type: "stop", time: 0, value: { x: 10, y: 0, z: 0 } }],
    });
    assert.equal(moved(motionWith([postureTrack]), postureTrack), false);
    assert.equal(moved(motionWith([postureTrack, headTrack, armTrack]), postureTrack), false);
  });

  test("returns true when another track moves trunk, root, or either leg", () => {
    for (const bone of ["spine", "leftUpperLeg", "rightLowerLeg"] as const) {
      const track = prepareHumanJointTrack({
        bone,
        blend: "replace",
        start: 0,
        end: 1,
        angles: [{ type: "stop", time: 0, value: { x: 5, y: 0, z: 0 } }],
      });
      assert.equal(moved(motionWith([postureTrack, track]), postureTrack), true, bone);
    }
  });
});
