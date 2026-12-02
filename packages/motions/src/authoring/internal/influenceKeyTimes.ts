import type { IAutoMovieMotionInfluence } from "@automovie/interface";

import type { IInfluenceKeyTime } from "./IInfluenceKeyTime";

/*
 * The seconds a change under an influence is keyed at: its opening and closing,
 * the ends of its ramps and, where `live`, every tenth of a second between them
 * for a change that follows something moving. A ramp without length steps, so
 * its second is the window's own end.
 */
export function influenceKeyTimes(
  influence: IAutoMovieMotionInfluence,
  live: boolean,
): IInfluenceKeyTime[] {
  const { start: start, end: end, rise, fall } = influence;
  const rises: number = start + rise;
  const falls: number = end - fall;
  const count: number = live ? Math.floor((falls - rises) / STEP) : 0;
  return [
    { type: "stop" as const, time: start },
    { type: "stop" as const, time: rises },
    ...Array.from(
      { length: count },
      (_unused: unknown, i: number): IInfluenceKeyTime => ({
        type: "pass",
        time: rises + ((i + 1) * (falls - rises)) / (count + 1),
      }),
    ),
    { type: "stop" as const, time: falls },
    { type: "stop" as const, time: end },
  ].filter(
    (
      key: IInfluenceKeyTime,
      i: number,
      keys: readonly IInfluenceKeyTime[],
    ): boolean => i === 0 || key.time > keys[i - 1]!.time,
  );
}

/*
 * Seconds between the keys that follow something moving: a tenth, the shortest
 * interval a pursuit corrects itself in (Craik 1947's intermittent operator
 * corrects at 0.2 s or more).
 */
const STEP: number = 0.1;
