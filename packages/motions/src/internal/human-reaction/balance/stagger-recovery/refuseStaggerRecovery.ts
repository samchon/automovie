import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStagger,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { STAGGER_MAX_STEPS } from "../stagger-bounds/STAGGER_MAX_STEPS";
import { STAGGER_SPEED_RESOLUTION } from "../stagger-bounds/STAGGER_SPEED_RESOLUTION";
import { STAGGER_VERIFICATION_BAND } from "../stagger-bounds/STAGGER_VERIFICATION_BAND";
import { staggerLimit } from "../staggerLimit";
import type { IAdmittedStagger } from "./IAdmittedStagger";

/**
 * Refuse a push no `STEPS` recovery steps catch: a fall.
 *
 * The refusal names the fastest push this body catches that way.
 *
 * @param context The stagger's context.
 * @param admitted The admission that found no recovery.
 * @returns The `parameter` refusal on `speed`.
 */
export function refuseStaggerRecovery(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStagger.IParams>,
  admitted: IAdmittedStagger,
): AutoMovieMotionHumanRefusal {
  const STEPS: typeof STAGGER_MAX_STEPS = STAGGER_MAX_STEPS;
  const VERIFIED: typeof STAGGER_VERIFICATION_BAND = STAGGER_VERIFICATION_BAND;
  const RESOLUTION: typeof STAGGER_SPEED_RESOLUTION = STAGGER_SPEED_RESOLUTION;
  const speed: number = context.params.speed;
  const caught: number = staggerLimit(
    context.body,
    context.entry,
    admitted.push,
    speed,
    admitted.fixed,
  );
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "speed",
    value: speed,
    feasible: { kind: "range", minimum: 0, maximum: caught, unit: "m/s" },
    reason: `a ${speed} m/s push this way is a fall: no ${STEPS} recovery steps within a person's measured step times and lengths and the legs' ranges catch it; this body catches up to ${caught.toFixed(2)} m/s pushed this way, to a centimetre per second, every push over the ${VERIFIED} m/s below it verified at every ${RESOLUTION} m/s`,
    fix: `push no harder than ${caught.toFixed(2)} m/s, or play the fall`,
  });
}
