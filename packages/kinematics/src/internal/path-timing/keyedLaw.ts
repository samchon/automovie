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
import type { timesFinding } from "./timesFinding";

/**
 * The pace of a whole way whose marks state their seconds.
 *
 * Only the time behind the last mark is free. A mark at the end leaves none, and then
 * the way has one duration. A course for another time passes every mark that comes before its
 * end. What the marks contradict each other in is told, and the law stands beside it.
 */
export function keyedLaw(
  props: Pick<AutoMovieKinematicsPathTiming.IProps, "marks" | "rests" | "start" | "end" | "tolerance">,
): IAutoMovieStagingResult<ITimingLaw, ITimingLaw> {
  const { rests, end, tolerance } = props;
  const { anchors, told }: ReturnType<typeof keyedAnchors> = keyedAnchors(
    props,
  );
  const knotsOf = (all: readonly IKeyedAnchor[]): readonly IKeyedKnot[] => [
    all[0],
    ...all.slice(1).flatMap((
      anchor: IKeyedAnchor,
      part: number,
    ): readonly IKeyedKnot[] => keyedKnots(all[part], anchor, rests, 0)),
  ];
  const pause: number = rests.filter(({ at }): boolean => at >= 1).reduce(
    (sum: number, { seconds }): number => sum + seconds,
    0,
  );
  const draw = (
    duration: number,
  ): Pick<ITimingPieces, "times" | "coefficients"> => {
    // A mark at the end is the end itself, which the last part leads to.
    const over: number = anchors.findIndex((
      { at, second }: IKeyedAnchor,
      index: number,
    ): boolean =>
      index > 0 && second >= duration - (at >= 1 ? pause : 0) - tolerance / 2);
    const passed: readonly IKeyedAnchor[] = over < 0
      ? anchors
      : anchors.slice(0, over);
    const last: IKeyedAnchor = passed[passed.length - 1];
    return keyedPieces([
      ...knotsOf(passed),
      ...keyedKnots(last, { at: 1, second: duration, rate: end }, rests, pause),
    ]);
  };
  const answer = (
    law: Omit<ITimingLaw, "scales" | "draw">,
  ): IAutoMovieStagingResult<ITimingLaw, ITimingLaw> => {
    const errors: readonly ReturnType<typeof timesFinding>[] = [
      ...told,
      ...(refuseKeyedRate(knotsOf(anchors))?.errors ?? []),
    ];
    const value: ITimingLaw = { ...law, scales: false, draw };
    return errors.length === 0
      ? { success: true, value }
      : { success: false, value, errors };
  };

  const last: IKeyedAnchor = anchors[anchors.length - 1];
  if (last.at >= 1) {
    const duration: number = last.second + last.wait;
    return answer({
      least: duration,
      most: duration,
      refuse: (asked: number): IAutoMovieStagingResult<never> =>
        refusePath({
          kind: "conflict",
          value: asked,
          expected: `${Number(duration.toPrecision(6))} s, the time of the mark at the end`,
          reason: `The mark at the end gives the way ${Number(duration.toPrecision(6))} s, and ${Number(asked.toPrecision(6))} s are stated.`,
          fix: "Leave out one of them.",
        }),
    });
  }

  const { waits, ways, shares }: IKeyedPart = keyedPart(last, 1, rests);
  const fixed: number = last.second + waits + pause;
  // A stated speed bounds the time of the part beside it.
  const longest = (part: number, rate: number | null): number =>
    rate === null || rate === 0
      ? Infinity
      : (GREATEST_RATE * ways[part]) / (rate * shares[part]);
  const most: number = fixed +
    Math.min(longest(0, last.rate), longest(ways.length - 1, end));
  return answer({
    least: Math.min(most, fixed + tolerance),
    most: most === Infinity ? null : most,
    refuse: (duration: number): IAutoMovieStagingResult<never> =>
      refuseLongTime(duration, most),
  });
}
