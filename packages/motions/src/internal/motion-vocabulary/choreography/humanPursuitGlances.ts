import type { IAutoMovieMotionHumanGaze } from "@automovie/interface";
import type { IHumanGazeModifier } from "../../gaze/IHumanGazeModifier";
import { prepareHumanGazeLayer } from "../../gaze/prepareHumanGazeLayer";
import { HUMAN_PURSUIT_GLANCE } from "./HUMAN_PURSUIT_GLANCE";

/**
 * Glances back at a pursuer: each turns the eyes and head toward the person
 * and returns them ahead after `GLANCE` seconds, leaving the trunk to the run.
 * Parameter at: The person looked back at, by subject id.
 * Parameter seconds: The film seconds at which a glance begins.
 * Returns: The internal gaze posture modifier.
 */
export function humanPursuitGlances(
  at: string,
  seconds: readonly number[],
): IHumanGazeModifier {
  return prepareHumanGazeLayer(
    seconds.map(
      (from: number): IAutoMovieMotionHumanGaze.ILayer => ({
        target: { kind: "person", subject: at, region: "forehead" },
        start: from,
        end: from + HUMAN_PURSUIT_GLANCE,
        with: "head",
      }),
    ),
    "glances",
  );
}
