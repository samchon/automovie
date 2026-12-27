import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { ILeg } from "../leg-solving/ILeg";
import { durationKeys } from "../staging-opening/durationKeys";
import { momentKeys } from "../staging-opening/momentKeys";
import { openMoments } from "./openMoments";

/**
 * Hand what has passed over to the times, in the numbers of a new reading.
 *
 * An event that has come stands at its second, and every other one is still open.
 */
export function passedTimes(
  staging: IAutoMovieResolvedStaging,
  { by, second, passed, curved }: Pick<ILeg, "by" | "second" | "passed" | "curved">,
  keys: readonly string[] = momentKeys(staging),
  pending: readonly AutoMovieKinematicsMomentTimes.IEvent[] = openMoments(
    staging,
  ).events,
): Pick<AutoMovieKinematicsMomentTimes.IProps, "events" | "past"> {
  const events: readonly AutoMovieKinematicsMomentTimes.IEvent[] = pending.map(
    ({ moment }) => ({
      moment,
      second: passed.get(keys[moment]!) ?? null,
    }),
  );
  if (by === null) return { events, past: null };
  return {
    events,
    past: {
      second,
      seconds: Float64Array.from(keys, (key) => passed.get(key) ?? Infinity),
      curved: durationKeys(staging, keys).flatMap((key, duration) => {
        const seconds: number | undefined = curved.get(key);
        return seconds === undefined ? [] : [{ duration, seconds }];
      }),
    },
  };
}
