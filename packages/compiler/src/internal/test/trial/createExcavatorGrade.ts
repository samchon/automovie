import type {
  IAutoMovieFrameOffset,
  IAutoMovieInstantReference,
  IAutoMovieStaging,
  IAutoMovieStagingCoursePoints,
  IAutoMovieStagingPath,
} from "@automovie/interface";

import { atEdge } from "./atEdge";
import { atMoment } from "./atMoment";
import { baseOf } from "./baseOf";
import { createExcavatorLevel } from "./createExcavatorLevel";
import { createExcavatorRig } from "./createExcavatorRig";
import { goalOnLevel } from "./goalOnLevel";
import { momentAt } from "./momentAt";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { poseExcavator } from "./poseExcavator";
import { spanOf } from "./spanOf";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import type { TrialVariant } from "./TrialVariant";
import { turnBy } from "./turnBy";

/**
 * The machine grades three lines side by side: it sets the teeth down, draws, lifts,
 * swings by 8 degrees and goes out again.
 *
 * No second is stated. The limits of the machine decide them all.
 */
export function createExcavatorGrade(scale: number, variant: TrialVariant): IAutoMovieStaging {
  const level: IAutoMovieFrameOffset = createExcavatorLevel();
  const point = (radius: number, height: number, swing: number, corner: boolean = false): IAutoMovieStagingCoursePoints.IPoint => {
    const angle: number = (swing * Math.PI) / 180;
    return {
      place: { x: radius * scale * Math.sin(angle), y: height * scale, z: radius * scale * Math.cos(angle) },
      ...(corner ? { corner } : {}),
    };
  };
  const way = (id: string, from: IAutoMovieInstantReference, to: IAutoMovieInstantReference, points: readonly IAutoMovieStagingCoursePoints.IPoint[]): IAutoMovieStagingPath => ({
    type: "path", id, location: TRIAL_LOCATION, during: spanOf(from, to), pace: { type: "fastest" },
    course: { type: "points", frame: level, in: onBody("machine", "tracks"), attitude: { type: "free" }, points },
  });
  return {
    ...TRIAL_SETTING, id: "excavator-grade", end: atEdge("grade", "end"),
    bodies: [placeGround(), placeBody("machine", createExcavatorRig(scale), { values: poseExcavator(9, 0, -60) }, true)],
    statements: [
      momentAt("begin", 0),
      {
        type: "cycle", id: "grade", location: TRIAL_LOCATION, from: atMoment("begin"), until: { type: "passes", count: 3 }, period: {},
        shift: { in: onBody("machine", "tracks"), by: { position: TRIAL_ORIGIN.position, rotation: turnBy("y", 8) } },
        members: [{
          phase: 0,
          statements: [
            { type: "instant", id: "down", location: TRIAL_LOCATION, bounds: [{ after: atEdge("grade", "begin"), least: 0, most: 0 }] },
            { type: "instant", id: "stop", location: TRIAL_LOCATION, bounds: [{ after: atMoment("down"), least: 0 }] },
            {
              type: "relation", id: "cut", location: TRIAL_LOCATION, during: spanOf(atMoment("down"), atMoment("stop")), meet: "frames",
              a: onBody("ground", "floor"), b: level, hold: { x: { type: "open" }, z: { type: "open" }, turnY: { type: "open" } },
            },
            way("draw", atMoment("down"), atMoment("stop"), [point(9, 0, 0), point(6, 0, 0)]),
            way("back", atMoment("stop"), atEdge("grade", "end"), [point(6, 0, 0), point(6, 1, 0, true), point(9, 1, 8, true), point(9, 0, 8)]),
            goalOnLevel("pitch", spanOf(atMoment("stop"), atEdge("grade", "end")), level),
            ...(variant === "bare" ? [] : [baseOf("strokes", "machine", spanOf(atMoment("down"), atEdge("grade", "end")), [
              { at: atMoment("down"), values: poseExcavator(9, 0, -60) }, { at: atMoment("stop"), values: poseExcavator(6, 0, -60) },
              { at: atEdge("grade", "end"), values: poseExcavator(9, 0, -60) },
            ])]),
          ],
        }],
      },
    ],
  };
}
