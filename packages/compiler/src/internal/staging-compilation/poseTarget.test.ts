import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createTrialReader } from "../test/trial/createTrialReader";
import { goalOnHeight } from "../test/trial/goalOnHeight";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";

/** Metres from the joint to the tip. */
const LENGTH: number = 0.5;

/** An arm on a post that swings about the upright and then lifts. Its rest is straight ahead. */
const crane: IAutoMovieRig = {
  type: "rig", id: "crane", location: TRIAL_LOCATION,
  links: [{ id: "post", mass: null, solids: [] }, { id: "arm", mass: null, solids: [] }],
  joints: [{
    id: "hinge", parent: "post", child: "arm", frame: TRIAL_ORIGIN,
    motion: {
      type: "axes",
      axes: [
        { id: "swing", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: 0 },
        { id: "lift", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -80, most: 80 }, rest: 0 },
      ],
    },
  }],
  sites: [{
    id: "tip", on: { type: "link", id: "arm", frame: { position: { x: 0, y: 0, z: LENGTH }, rotation: TRIAL_ORIGIN.rotation } },
    surface: { type: "point" },
  }],
};

/** The base swings the arm to a side until 1 s, and at 2 s the tip shall be at half its length above the joint. */
const stage = (swing: number): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: "crane-keeps", end: atMoment("end"),
  bodies: [placeBody("crane", crane, {}, true)],
  statements: [
    momentAt("begin", 0), momentAt("half", 1), momentAt("reached", 2), momentAt("end", 3),
    baseOf("turns", "crane", spanOf(atMoment("begin"), atMoment("half")), [
      { at: atMoment("begin"), values: [{ of: "hinge", axis: "swing", value: 0 }] },
      { at: atMoment("half"), values: [{ of: "hinge", axis: "swing", value: swing }] },
    ]),
    goalOnHeight("lifts", atMoment("reached"), onBody("crane", "tip"), LENGTH / 2),
  ],
});

/** The same arm with a flag at its tip that a gear lifts by twice the angle, or by which the arm is lifted. */
const geared = (isLed: boolean): IAutoMovieRig => {
  const [lift, flag] = [{ of: "hinge", axis: "lift" }, { of: "pin", axis: "lift" }];
  const [leader, follower] = isLed ? [lift, flag] : [flag, lift];
  const [slow, fast] = isLed ? [80, 160] : [160, 80];
  return {
    ...crane, id: "geared",
    links: [...crane.links, { id: "flag", mass: null, solids: [] }],
    joints: [...crane.joints!, {
      id: "pin", parent: "arm", child: "flag", frame: { position: { x: 0, y: 0, z: LENGTH }, rotation: TRIAL_ORIGIN.rotation },
      motion: { type: "axes", axes: [{ id: "lift", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -160, most: 160 }, rest: 0 }] },
    }],
    couplings: [{ type: "table", id: "gear", leader: leader!, follower: follower!, rows: [{ leader: -slow!, follower: -fast! }, { leader: slow!, follower: fast! }] }],
  };
};

describe("A joint that leads others or follows them", (): void => {
  for (const isLed of [true, false])
    test(`the arm reaches the height while it ${isLed ? "leads" : "follows"} the flag behind its tip`, (): void => {
      const reader = createTrialReader({
        ...stage(20), id: "geared", bodies: [placeBody("crane", geared(isLed), {}, true)],
      });
      near(reader.frame("crane", "tip", 2).position.y, LENGTH / 2, TRIAL_SETTING.tolerance.distance, "height of the tip");
      near(reader.value("crane", "hinge.lift", 2), -30, 1, "lift");
      near(reader.value("crane", "pin.lift", 2), 2 * reader.value("crane", "hinge.lift", 2), 0.1, "the flag keeps to the gear");
    });
});

describe("The value of a coordinate behind its base", (): void => {
  for (const swing of [20, -15])
    test(`a swing of ${swing} degrees stays while the arm lifts`, (): void => {
      const reader = createTrialReader(stage(swing));
      for (const second of [1, 1.25, 1.5, 2, 3]) near(reader.value("crane", "hinge.swing", second), swing, 0.05, `swing at ${second} s`);
      // A turn by a positive angle about X takes the tip down.
      near(reader.value("crane", "hinge.lift", 2), -30, 1, "lift");
      near(reader.frame("crane", "tip", 2).position.y, LENGTH / 2, TRIAL_SETTING.tolerance.distance, "height of the tip");
    });
});
