import type { IAutoMovieFrameOffset, IAutoMovieStaging } from "@automovie/interface";

import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { createExcavatorLevel } from "./createExcavatorLevel";
import { createExcavatorRig } from "./createExcavatorRig";
import { momentAt } from "./momentAt";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { poseExcavator } from "./poseExcavator";
import { spanOf } from "./spanOf";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import type { TrialVariant } from "./TrialVariant";
import { TRIAL_WORLD } from "./TRIAL_WORLD";

/**
 * The teeth of the machine draw a level line on the ground from 9 to 6 m, while the
 * bucket keeps its pitch.
 *
 * Three hinges meet three conditions, so the answer is known at every second. Eight
 * seconds with ramps of three keep every hinge within its speed and acceleration.
 */
export function createExcavatorHold(scale: number, variant: TrialVariant): IAutoMovieStaging {
  const level: IAutoMovieFrameOffset = createExcavatorLevel();
  return {
    ...TRIAL_SETTING, id: "excavator-hold", end: atMoment("end"),
    bodies: [placeGround(), placeBody("machine", createExcavatorRig(scale), { values: poseExcavator(9, 0, -60) }, true)],
    statements: [
      momentAt("begin", 0), momentAt("end", 8),
      {
        type: "relation", id: "cut", location: TRIAL_LOCATION, during: spanOf(atMoment("begin")), meet: "frames",
        a: onBody("ground", "floor"), b: level, hold: { z: { type: "open" } },
      },
      {
        type: "path", id: "line", location: TRIAL_LOCATION, during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "even", ramp: 3 },
        course: {
          type: "points", frame: level, in: TRIAL_WORLD, attitude: { type: "free" },
          points: [{ place: { x: 0, y: 0, z: 9 * scale } }, { place: { x: 0, y: 0, z: 6 * scale } }],
        },
      },
      ...(variant === "bare" ? [] : [baseOf("draw", "machine", spanOf(atMoment("begin"), atMoment("end")), [
        { at: atMoment("begin"), values: poseExcavator(9, 0, -60) }, { at: atMoment("end"), values: poseExcavator(6, 0, -60) },
      ], { pace: { type: "eased" } })]),
    ],
  };
}
