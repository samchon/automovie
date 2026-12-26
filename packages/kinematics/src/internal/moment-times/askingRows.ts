import type { IAutoMovieResolvedDuration } from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentPlan } from "./IMomentPlan";
import type { IMomentRow } from "./IMomentRow";
import { classifyRows } from "./classifyRows";
import { idleMoments } from "./idleMoments";
import { waitingMoments } from "./waitingMoments";

/**
 * The durations that ask for something in this plan.
 *
 * A statement that will be called off does not have to end within the staging or within
 * the life of a body, and neither has what waits for it: only the moment that calls it
 * off has to. The same holds for a moment inside a statement that ended before it, and for an
 * instant that only such statements name. So a plan that will not be carried out is not
 * refused for want of time, and hurries nothing.
 */
export function askingRows(
  props: AutoMovieKinematicsMomentTimes.IProps,
  { seconds, cuts, left, inner }: IMomentPlan,
  never: readonly boolean[],
): readonly IMomentRow[] {
  const coming: readonly AutoMovieKinematicsMomentTimes.ICut[] = cuts.filter(
    ({ moment }): boolean => !never[moment],
  );
  const loose: Set<number> = new Set(
    waitingMoments(
      props,
      seconds,
      coming.flatMap(({ from, to }): number[] =>
        [from, to].filter((moment: number): boolean => seconds[moment] === null),
      ),
    ),
  );
  for (const { moment } of coming) loose.delete(moment);
  const idle: ReadonlySet<number> = idleMoments(props, seconds, (cut: number): boolean => !never[cut]);
  return classifyRows(props, never).filter(
    ({ duration, from }: IMomentRow): boolean => {
      const { statement, limit }: IAutoMovieResolvedDuration = props.durations[duration];
      const staging: boolean = statement === null && limit === null;
      return !left.has(duration) && !(staging && (loose.has(from) || idle.has(from) || inner.has(from)));
    },
  );
}
