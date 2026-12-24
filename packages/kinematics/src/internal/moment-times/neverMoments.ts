import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentPlan } from "./IMomentPlan";
import { waitingMoments } from "./waitingMoments";

/**
 * Which moments do not come in this plan: those of events that do not happen, what was
 * called off, and all that wait for them.
 */
export function neverMoments(
  props: AutoMovieKinematicsMomentTimes.IProps,
  { seconds, never }: IMomentPlan,
): readonly boolean[] {
  const gone: ReadonlySet<number> = waitingMoments(props, seconds, never);
  return props.moments.map((_, moment: number): boolean => gone.has(moment));
}
