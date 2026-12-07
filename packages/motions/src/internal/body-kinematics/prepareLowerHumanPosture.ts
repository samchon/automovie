import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanPostureShort } from "../jump/prepareHumanPostureShort";
import { HUMAN_POSTURE_KNEE } from "./HUMAN_POSTURE_KNEE";
import { prepareLowerHumanPostureToPlants } from "./prepareLowerHumanPostureToPlants";

/**
 * A posture with its root lowered along gravity to the highest height at which
 * every planted leg reaches its goal with at least `knee` degrees of knee
 * flexion: a standing body bends its knees rather than letting a foot leave its
 * plant, the root adjustment of footskate cleanup (Kovar, Schreiner and
 * Gleicher 2002). The hip joints are read from the posture's root, heading and
 * trunk joints, so a turned or listed pelvis counts. A leg whose goal lies
 * horizontally beyond its reach cannot be helped by lowering and is left to the
 * audits.
 *
 * Every query collects its world plants, resolves current hips and runs the
 * greatest-drop law. The fixed reach is prepared once, through
 * `prepareHumanPostureShort`. Body dimensions and knee must remain unchanged or
 * be prepared again.
 * Parameter body: The performer's body.
 * Returns: The stage of the least knee flexion, degrees, a planted leg's
 * (`HUMAN_POSTURE_KNEE`) when absent, and the hip's largest vertical step a
 * frame of the audit's rate in the motion the posture is read from, metres (its
 * law's planned hip trajectory); given, the reach is eased over the soft band
 * that step asks (`solveHumanPostureReach`), so the knee straightens
 * continuously; absent, the reach is hard. Its reader gives the posture, its
 * root lowered when needed; legs with `planted` goals are kept reachable.
 */
export function prepareLowerHumanPosture(
  body: IAutoMovieMotionHumanBody,
): (
  knee?: number,
  step?: number,
) => (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const reach = prepareHumanPostureShort(body);
  const lower = prepareLowerHumanPostureToPlants(body);
  return (knee: number = HUMAN_POSTURE_KNEE, step?: number) => {
    const short = reach(knee, step);
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => lower(posture, short);
  };
}
