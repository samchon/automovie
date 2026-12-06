import type { IAutoMovieHumanPoseChannels } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_POSE_CHANNELS } from "../../joint/pose-channels/HUMAN_POSE_CHANNELS";
import { HUMAN_PELVIC_SHARE_EXTENSION } from "./HUMAN_PELVIC_SHARE_EXTENSION";

describe("HUMAN_PELVIC_SHARE_EXTENSION", () => {
  test("is the hip flexion channel's negative lower bound, as a positive allowance", () => {
    const hip: IAutoMovieHumanPoseChannels.Channel | undefined = HUMAN_POSE_CHANNELS.find(
      (row: IAutoMovieHumanPoseChannels.Channel): boolean => row[0] === "legs.<side>.hip.flexion",
    );
    assert.notEqual(hip, undefined);
    assert.equal(HUMAN_PELVIC_SHARE_EXTENSION, -hip![4]);
    assert.ok(HUMAN_PELVIC_SHARE_EXTENSION > 0);
  });
});
