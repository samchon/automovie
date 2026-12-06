import type { IAutoMovieMotionHumanPreparedJoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanMotionDrives } from "./humanMotionDrives";

const FINGER: IAutoMovieMotionHumanPreparedJoint = {
  type: "joint",
  bone: "rightIndexDistal",
  start: 0,
  end: 1,
  angles: { times: [0, 1], width: 3, degree: 0, coefficients: [20, 0, 0] },
  blend: "replace",
};

test("a hand contact reserves that hand independently of its tracks", () => {
  const grasp = {
    tracks: [],
    contacts: [
      {
        part: "leftHand",
        kind: "grip",
        start: 0,
        end: 1,
        support: { kind: "prop", subject: "brush" },
      },
    ],
  } satisfies Parameters<typeof humanMotionDrives>[0];
  assert.equal(humanMotionDrives(grasp, "left"), true);
  assert.equal(humanMotionDrives(grasp, "right"), false);
});

test("articulation reserves its own hand unless the track is incidental", () => {
  const active = { tracks: [FINGER], contacts: [] };
  assert.equal(humanMotionDrives(active, "right"), true);
  assert.equal(humanMotionDrives(active, "left"), false);
  assert.equal(
    humanMotionDrives(
      { tracks: [{ ...FINGER, driven: false }], contacts: [] },
      "right",
    ),
    false,
  );
});
