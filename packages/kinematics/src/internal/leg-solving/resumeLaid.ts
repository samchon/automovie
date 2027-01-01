import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { rootSections } from "../root-carrying/rootSections";
import type { IOpenedLeg } from "./IOpenedLeg";
import type { ITimed } from "./ITimed";
import { resumeStated } from "./resumeStated";

/**
 * Let what is stated for all bodies go on from what is finished.
 *
 * @param laid One entry for each body over its whole life, as the plan of the leg states it.
 * @returns The same entries at the begin of a staging.
 */
export function resumeLaid(
  timed: ITimed,
  laid: readonly IAutoMovieResolvedPieces[],
  { bodies, finished }: Pick<IOpenedLeg, "bodies" | "finished">,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  if (finished === null) return { success: true, value: laid };
  const second: number = timed.schedule.seconds[timed.begin]!;
  const sections: ReturnType<typeof rootSections> = rootSections(timed, true);
  const stated: IAutoMovieResolvedPieces[] = [];
  for (const entry of laid) {
    const { body, interval } = entry;
    const front: IAutoMovieResolvedPieces | undefined = finished.stated.find(
      (one) => one.body === body,
    );
    if (front === undefined) stated.push(entry);
    else if (!bodies.has(body) || interval.end <= second) stated.push(front);
    else if (second <= interval.start) stated.push(entry);
    else {
      const isLed: boolean =
        // What lies in the axes of a bearer is no place in the world from which a base could take it over.
        finished.led.some((one) => one.body === body && one.in === undefined && one.interval.start < second && second <= one.interval.end) ||
        sections.some((one) => one.body === body && one.by === "base" && one.interval.start < second && second <= one.interval.end);
      const resumed: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = resumeStated(
        timed,
        front,
        entry,
        second,
        isLed,
      );
      if (!resumed.success) return resumed;
      stated.push(resumed.value);
    }
  }
  return { success: true, value: stated };
}
