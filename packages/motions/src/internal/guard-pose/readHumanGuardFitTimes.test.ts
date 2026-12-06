import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { readHumanGuardFitTimes } from "./readHumanGuardFitTimes";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

/** A joint curve over [start, end] keyed at `times`. */
function joint(bone: AutoMovieHumanoidBone, times: number[], entered?: true): IAutoMovieMotionHumanPreparedJoint {
  return {
    type: "joint",
    bone,
    start: times[0]!,
    end: times.at(-1)!,
    angles: { times, width: 3, degree: 1, coefficients: [] },
    blend: "replace",
    ...(entered === undefined ? {} : { entered }),
  };
}

function posture(channels: AutoMovieMotionHumanChannel[], start: number, end: number): IAutoMovieMotionHumanPreparedPosture {
  return {
    type: "posture",
    name: "posture",
    slot: 0,
    over: false,
    channels,
    driven: [],
    start,
    end,
    read: () => {
      throw new Error("A fit time reads no posture");
    },
  };
}

function times(tracks: IAutoMovieMotionHumanPreparedTrack[]): readonly number[] {
  return readHumanGuardFitTimes([{ tracks }], 1, 3);
}

test("fits at the window's ends and at every head or trunk key and span edge inside it", () => {
  assert.deepEqual(
    times([joint("head", [0.5, 1.5, 2.5, 3.5]), posture(["trunk", "leftArm"], 1.2, 2.8)]),
    [1, 1.2, 1.5, 2.5, 2.8, 3],
  );
});

test("ignores limb joints, entered joints, postures off the head and trunk, and spans outside the window", () => {
  assert.deepEqual(
    times([
      joint("leftUpperArm", [1.2, 1.8]),
      joint("spine", [1.4, 1.6], true),
      posture(["leftLeg"], 1.3, 2.7),
      joint("neck", [3, 3.5]),
      posture(["head"], 0, 1),
    ]),
    [1],
  );
});
