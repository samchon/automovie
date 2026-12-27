import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentAsking } from "./IMomentAsking";
import type { IMomentGround } from "./IMomentGround";
import type { IMomentPlan } from "./IMomentPlan";
import { idleMoments } from "./idleMoments";
import { waitingMoments } from "./waitingMoments";

/**
 * Find what a plan asks for, whatever its durations want.
 *
 * Moments do not come when their event does not happen, when they were called off, or when they
 * wait for such a one. A statement that will be called off does not have to end within the staging
 * or within the life of a body, and neither has what waits for it: only the moment that calls it
 * off has to. The same holds for a moment inside a statement that ended before it, and for an
 * instant that only such statements name. So a plan that will not be carried out is not
 * refused for want of time, and hurries nothing.
 */
export function prepareAsking(
  props: Pick<AutoMovieKinematicsMomentTimes.IProps, "moments" | "durations" | "readers">,
  ground: IMomentGround,
  { seconds, cuts, left, inner, never: called }: IMomentPlan,
): IMomentAsking {
  const gone: ReadonlySet<number> = waitingMoments(ground, seconds, called);
  const never: readonly boolean[] = props.moments.map((_, moment) =>
    gone.has(moment),
  );
  const coming: readonly AutoMovieKinematicsMomentTimes.ICut[] = cuts.filter(
    ({ moment }) => !never[moment],
  );
  const loose: Set<number> = new Set(
    waitingMoments(
      ground,
      seconds,
      coming.flatMap(({ from, to }) =>
        [from, to].filter((moment) => seconds[moment] === null),
      ),
    ),
  );
  for (const { moment } of coming) loose.delete(moment);
  const idle: ReadonlySet<number> = idleMoments(
    props,
    ground,
    seconds,
    (cut) => !never[cut],
  );
  return {
    never,
    asks: props.durations.map(({ from, limit, statement }, duration) => {
      const staging: boolean = statement === null && limit === null;
      return !left.has(duration) && !(staging && (loose.has(from) || idle.has(from) || inner.has(from)));
    }),
  };
}
