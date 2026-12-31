import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingMeeting,
} from "@automovie/interface";

import { compareMeetings } from "../contact-resting/compareMeetings";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IPairMeeting } from "./IPairMeeting";
import { askedTime } from "./askedTime";

/** Find every meeting that happens, from the weakest to the one that counts over all others (`compareMeetings`). */
export function findMeetings(
  context: IMeasureContext,
): readonly IPairMeeting[] {
  return context.staging.statements.flatMap((resolved, statement) => {
    if (resolved.statement.type !== "meeting") return [];
    const time = askedTime(context, resolved);
    if (typeof time === "string") return [];
    const { law, rank } = resolved.statement as AutoMovieResolvedNumbers<IAutoMovieStagingMeeting>;
    const [a, b] = resolved.sets;
    return [{ statement, law, ...(rank !== undefined && { rank }), interval: time.interval, a: a!, b: b! }];
  }).sort(compareMeetings);
}
