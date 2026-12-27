import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentGround } from "./IMomentGround";
import { isOwnDuration } from "./isOwnDuration";

/**
 * Prepare what all plans of a staging read of its moments and durations.
 *
 * A moment waits along the durations of whoever owns it, and one at a share waits for both moments
 * around it. The two ends of the staging wait for nothing.
 */
export function prepareGround(
  { moments, durations }: Pick<AutoMovieKinematicsMomentTimes.IProps, "moments" | "durations">,
): IMomentGround {
  const own: readonly boolean[] = durations.map((duration) =>
    isOwnDuration(moments, duration),
  );
  const waits: number[][] = moments.map(() => []);
  for (const [index, { from, to }] of durations.entries())
    if (to > 1 && own[index]) waits[from].push(to);
  for (const [moment, { between }] of moments.entries())
    if (between !== null) {
      waits[between.from].push(moment);
      waits[between.to].push(moment);
    }
  return { own, waits };
}
