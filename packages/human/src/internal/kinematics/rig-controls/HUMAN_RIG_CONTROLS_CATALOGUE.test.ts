import type { IAutoMovieHumanPoseChannels } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_POSE_CHANNELS } from "../../joint/pose-channels/HUMAN_POSE_CHANNELS";
import { HUMAN_RIG_CONTROLS_CATALOGUE } from "./HUMAN_RIG_CONTROLS_CATALOGUE";

describe("HUMAN_RIG_CONTROLS_CATALOGUE", () => {
  test("expands a sided row to left then right and keeps an unsided row once", () => {
    const sided: number = HUMAN_POSE_CHANNELS.filter((row: IAutoMovieHumanPoseChannels.Channel): boolean =>
      row[0].includes("<side>"),
    ).length;
    assert.equal(HUMAN_RIG_CONTROLS_CATALOGUE.length, HUMAN_POSE_CHANNELS.length + sided);
    const [left, right] = HUMAN_RIG_CONTROLS_CATALOGUE.filter((channel): boolean =>
      channel.path.endsWith(".knee.flexion"),
    );
    assert.equal(left!.path, "legs.left.knee.flexion");
    assert.equal(right!.path, "legs.right.knee.flexion");
    const jaw = HUMAN_RIG_CONTROLS_CATALOGUE.find((channel): boolean => channel.path === "head.jaw.opening");
    assert.deepEqual(jaw, { path: "head.jaw.opening", bone: "jaw", parts: ["head", "jaw", "opening"], minimum: 0, maximum: 52.9 });
  });

  test("names the sided bone and splits the path into its parts", () => {
    const eye = HUMAN_RIG_CONTROLS_CATALOGUE.find((channel): boolean => channel.path === "head.eyes.right.vertical");
    assert.deepEqual(eye, {
      path: "head.eyes.right.vertical",
      bone: "rightEye",
      parts: ["head", "eyes", "right", "vertical"],
      minimum: -30,
      maximum: 30,
    });
  });
});
