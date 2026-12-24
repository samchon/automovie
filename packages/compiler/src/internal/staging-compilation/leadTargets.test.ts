import type { IAutoMovieInstantNamed, IAutoMovieRig, IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { createTrialReader } from "../test/trial/createTrialReader";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import type { ITrialReader } from "../test/trial/ITrialReader";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";

const { angle, distance } = TRIAL_SETTING.tolerance;
const OPEN = { type: "open" } as const;

const play = (rig: IAutoMovieRig, statements: readonly IAutoMovieStagingStatement[]): ITrialReader => {
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "leads", end: atMoment("end"),
    bodies: [placeBody("arm", rig, {}, true)],
    statements: [momentAt("begin", 0), momentAt("half", 4), momentAt("end", 8), ...statements],
  };
  return createTrialReader(staging);
};

/** The wish that the end is turned by some degrees about +Y, behind some whole turns when they are stated. */
const turned = (id: string, at: IAutoMovieInstantNamed, degrees: number, count?: number): IAutoMovieStagingStatement => ({
  type: "goal", id, location: TRIAL_LOCATION, when: { type: "moment", at },
  aim: {
    type: "frame", in: TRIAL_WORLD, frame: onBody("arm", "tip"),
    hold: { x: OPEN, y: OPEN, z: OPEN, turnX: OPEN, turnY: { type: "held", value: degrees }, turnZ: OPEN },
    ...(count === undefined ? {} : { turns: { axis: { x: 0, y: 1, z: 0 }, count } }),
  },
});

/** One hinge about +Y that can make several turns to both sides. */
const spindle: IAutoMovieRig = ((): IAutoMovieRig => {
  const rig: IAutoMovieRig = createReachRig("spindle", ["y"], 1, 0);
  return {
    ...rig,
    joints: rig.joints!.map((joint) =>
      joint.motion.type !== "axes"
        ? joint
        : { ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, range: { least: -2000, most: 2000 } })) } },
    ),
  };
})();

describe("Whole turns through the targets of a joint", (): void => {
  test("turns are made on the way and stay when the next goal states none", (): void => {
    const reader = play(spindle, [turned("spins", atMoment("half"), 30, 2), turned("goes-on", atMoment("end"), 60)]);
    near(reader.value("arm", "h0.turn", 4), 750, angle, "behind two turns");
    near(reader.value("arm", "h0.turn", 8), 780, angle, "the shortest way from there");
  });

  test("the turns of the second goal count from the first one", (): void => {
    const reader = play(spindle, [turned("spins", atMoment("half"), 30, 2), turned("back", atMoment("end"), 60, -1)]);
    near(reader.value("arm", "h0.turn", 8), 420, angle, "one turn back and the part that remains");
  });
});

describe("A straight way in space through the targets of an arm", (): void => {
  const goal = goalOnPlace("reaches", atMoment("half"), onBody("arm", "tip"), { x: 0, y: 0, z: 1.2 });
  const arm: IAutoMovieRig = createReachRig("arm", ["y", "y"], 1, 60);

  test("half way the end is on the middle of the line, and both ends stay", (): void => {
    const reader = play(arm, [{ ...goal, approach: { straight: 1 } }]);
    const [from, middle, to] = [0, 2, 4].map((second) => reader.frame("arm", "tip", second).position);
    for (const axis of ["x", "y", "z"] as const) {
      near(middle![axis], (from![axis] + to![axis]) / 2, 2 * distance, `the middle along ${axis}`);
      near(to![axis], { x: 0, y: 0, z: 1.2 }[axis], distance, `the goal along ${axis}`);
    }
  });
});
