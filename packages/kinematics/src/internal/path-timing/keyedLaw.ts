import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import { GREATEST_RATE } from "./GREATEST_RATE";
import type { IKeyedAnchor } from "./IKeyedAnchor";
import type { IKeyedKnot } from "./IKeyedKnot";
import type { IKeyedPart } from "./IKeyedPart";
import type { ITimingLaw } from "./ITimingLaw";
import type { ITimingPieces } from "./ITimingPieces";
import { keyedAnchors } from "./keyedAnchors";
import { keyedKnots } from "./keyedKnots";
import { keyedPart } from "./keyedPart";
import { keyedPieces } from "./keyedPieces";
import { refuseKeyedRate } from "./refuseKeyedRate";
import { refuseLongTime } from "./refuseLongTime";
import { refusePath } from "./refusePath";

/**
 * The pace of a whole way whose marks state their seconds.
 *
 * Only the time behind the last mark is free. A mark at the end leaves none, and then
 * the way has one duration.
 */
export function keyedLaw(
  props: Pick<AutoMovieKinematicsPathTiming.IProps, "marks" | "rests" | "start" | "end" | "tolerance">,
): IAutoMovieStagingResult<ITimingLaw> {
  const { rests, end, tolerance } = props;
  const found: IAutoMovieStagingResult<readonly IKeyedAnchor[]> = keyedAnchors(props);
  if (!found.success) return found;
  const anchors: readonly IKeyedAnchor[] = found.value;
  const known: readonly IKeyedKnot[] = [
    anchors[0],
    ...anchors.slice(1).flatMap((anchor: IKeyedAnchor, part: number): readonly IKeyedKnot[] => keyedKnots(anchors[part], anchor, rests)),
  ];
  const wrong = refuseKeyedRate(known);
  if (wrong !== null) return wrong;

  const last: IKeyedAnchor = anchors[anchors.length - 1];
  if (last.at >= 1) {
    const duration: number = last.second + last.wait;
    const course: Pick<ITimingPieces, "times" | "coefficients"> = keyedPieces(
      last.wait > 0 ? [...known, { at: last.at, second: duration, rate: 0 }] : known,
    );
    return {
      success: true,
      value: {
        least: duration,
        most: duration,
        scales: false,
        draw: (): Pick<ITimingPieces, "times" | "coefficients"> => course,
        refuse: (asked: number): IAutoMovieStagingResult<never> =>
          refusePath({
            kind: "conflict",
            value: asked,
            expected: `${Number(duration.toPrecision(6))} s, the time of the mark at the end`,
            reason: `The mark at the end gives the way ${Number(duration.toPrecision(6))} s, and ${Number(asked.toPrecision(6))} s are stated.`,
            fix: "Leave out one of them.",
          }),
      },
    };
  }

  const pause: number = rests.filter(({ at }): boolean => at >= 1).reduce((sum: number, { seconds }): number => sum + seconds, 0);
  const { waits, ways, shares }: IKeyedPart = keyedPart(last, 1, rests);
  const fixed: number = last.second + waits + pause;
  // A stated speed bounds the time of the part beside it.
  const longest = (part: number, rate: number | null): number =>
    rate === null || rate === 0 ? Infinity : (GREATEST_RATE * ways[part]) / (rate * shares[part]);
  const most: number = fixed + Math.min(longest(0, last.rate), longest(ways.length - 1, end));
  return {
    success: true,
    value: {
      least: Math.min(most, fixed + tolerance),
      most: most === Infinity ? null : most,
      scales: false,
      draw: (duration: number): Pick<ITimingPieces, "times" | "coefficients"> =>
        keyedPieces([
          ...known,
          ...keyedKnots(last, { at: 1, second: duration - pause, rate: end }, rests),
          ...(pause > 0 ? [{ at: 1, second: duration, rate: 0 }] : []),
        ]),
      refuse: (duration: number): IAutoMovieStagingResult<never> => refuseLongTime(duration, most),
    },
  };
}
