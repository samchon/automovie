import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { IKeyedAnchor } from "./IKeyedAnchor";
import { PLACE_ROUNDING } from "./PLACE_ROUNDING";
import { SPEED_ROUNDING } from "./SPEED_ROUNDING";
import { keyedPart } from "./keyedPart";
import { refusePath } from "./refusePath";

/**
 * The begin of a keyed way and its marks, each with the pause that is stated there.
 *
 * A mark at a rest is passed at speed 0. A mark at the end is the end itself and has its
 * speed. The order of the marks and the time between them are checked here.
 */
export function keyedAnchors({
  marks,
  rests,
  start,
  end,
}: Pick<AutoMovieKinematicsPathTiming.IProps, "marks" | "rests" | "start" | "end">): IAutoMovieStagingResult<readonly IKeyedAnchor[]> {
  const pauseAt = (place: number): number | null => {
    const here: readonly AutoMovieKinematicsPathTiming.IRest[] = rests.filter(({ at }): boolean => Math.abs(at - place) <= PLACE_ROUNDING);
    return here.length === 0 ? null : here.reduce((sum: number, { seconds }): number => sum + seconds, 0);
  };
  const anchors: IKeyedAnchor[] = [{ at: 0, second: 0, rate: start, wait: pauseAt(0) ?? 0 }];
  for (const { at: stated, second, rate } of marks) {
    // The begin itself may be among the marks.
    if (stated <= PLACE_ROUNDING && second === 0) continue;
    const at: number = Math.abs(stated - 1) <= PLACE_ROUNDING ? 1 : stated;
    const last: IKeyedAnchor = anchors[anchors.length - 1];
    if (at < last.at || at > 1 || second <= last.second)
      return refusePath({
        kind: "conflict",
        value: at,
        expected: "Marks in the order of the way, each at a later second than the one before",
        reason: `The mark at parameter ${Number(at.toPrecision(6))} and ${Number(second.toPrecision(6))} s comes after the one at ${Number(last.at.toPrecision(6))} and ${Number(last.second.toPrecision(6))} s.`,
        fix: "State the marks in the order in which the way passes them.",
      });
    const pause: number | null = pauseAt(at);
    const own: number | null = pause !== null ? 0 : at >= 1 ? end : null;
    if (own !== null && rate !== null && Math.abs(rate - own) > SPEED_ROUNDING * Math.max(rate, own))
      return refusePath({
        kind: "conflict",
        value: rate,
        expected: `A change of the parameter of ${Number(own.toPrecision(6))} per second at this mark, or none stated`,
        reason: pause !== null
          ? `The way rests at parameter ${Number(at.toPrecision(6))}, and a speed is stated there.`
          : "The mark at the end and the end itself state two speeds.",
        fix: "Leave out one of them.",
      });
    const waits: number = keyedPart(last, at, rests).waits;
    if (second - last.second <= waits)
      return refusePath({
        kind: "missed",
        value: second,
        expected: `More than ${Number((last.second + waits).toPrecision(6))} s`,
        reason: `The mark at parameter ${Number(at.toPrecision(6))} is reached ${Number((second - last.second).toPrecision(6))} s after the one before, and the pauses between them take ${Number(waits.toPrecision(6))} s.`,
        fix: "State a later second or shorter pauses.",
      });
    anchors.push({ at, second, rate: own ?? rate, wait: pause ?? 0 });
  }
  return { success: true, value: anchors };
}
