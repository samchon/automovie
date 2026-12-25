import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { ITimed } from "./ITimed";
import { stretchesOf } from "./stretchesOf";

/**
 * The bodies whose movement no step up to this one has found, each with its time.
 *
 * What stands fixed and has no coordinate is known from the begin on, whichever step it belongs to.
 */
export function laterStretches(
  timed: Pick<ITimed, "schedule" | "steps" | "staging">,
  step: number,
): readonly AutoMovieKinematicsClearanceMeasuring.ISpan[] {
  return stretchesOf(timed, step + 1, timed.steps.length).filter(({ body }) => {
    const { fixed, rig } = timed.staging.bodies[body]!;
    return !fixed || rig.coordinates.length > 0;
  });
}
