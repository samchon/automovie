import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import type { IKey } from "./IKey";
import { joints } from "./joints";

describe("joints", () => {
  // The tracks read only each key's type, time and posture joints.
  const key = (type: IKey["type"], time: number, posed: IAutoMovieMotionHumanPosture["joints"]): IKey =>
    ({ type, time, posture: { joints: posed } }) as unknown as IKey;
  const keys = [
    key("stop", 0, { leftUpperLeg: [10, 0, 0] }),
    key("pass", 1, { leftUpperLeg: [20, 2, 0], spine: [5, 0, 1] }),
  ];

  test("keys every bone any key poses, holding a bone a key leaves out at zero", () => {
    assert.deepEqual(joints(keys, 2, new Set()), [
      prepareHumanJointTrack({
        start: 0,
        end: 2,
        bone: "leftUpperLeg",
        blend: "replace",
        angles: [
          { type: "stop", time: 0, value: { x: 10, y: 0, z: 0 } },
          { type: "pass", time: 1, value: { x: 20, y: 2, z: 0 } },
        ],
      }),
      prepareHumanJointTrack({
        start: 0,
        end: 2,
        bone: "spine",
        blend: "replace",
        angles: [
          { type: "stop", time: 0, value: { x: 0, y: 0, z: 0 } },
          { type: "pass", time: 1, value: { x: 5, y: 0, z: 1 } },
        ],
      }),
    ]);
  });

  test("leaves out every bone on a held channel", () => {
    const tracks = joints(keys, 2, new Set([motionHumanChannel("spine")]));
    assert.deepEqual(
      tracks.map((track) => (track.type === "joint" ? track.bone : track.type)),
      ["leftUpperLeg"],
    );
  });
});
