import type { AutoMovieHumanSide, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IParams as IAquaticArtisticScheduleParams } from "./aquatic-artistic-schedule/IParams";
import type { ISchedule as IAquaticArtisticScheduleSchedule } from "./aquatic-artistic-schedule/ISchedule";
import { DURATION as AQUATIC_ARTISTIC_SCHEDULE_DURATION } from "./aquatic-artistic-schedule/DURATION";

/**
 * An artistic figure's schedule over its 4 s: the flat scull, the support scull
 * from 1.35 s, the figure at 2.3 s and the return from 3.15 s, all delayed by
 * 0.35 s per phase step; an assisted role grips 0.14 s either side of the
 * figure (`supportAcquire`, `supportRelease`). A flyer bears on its two bases
 * (World Aquatics Artistic Swimming Manual, Group B), its left foot on the left
 * base's right palm and its right foot on the right base's left palm, the hands
 * nearest the group's middle. The timing is authored for this film figure.
 * Parameter subject: The performer.
 * Parameter params: The performer's role, its bases when it flies, and its delay ratio.
 * Returns: The schedule.
 * When a flyer has no bases, two of the same, or itself
 * among them.
 */
export function aquaticArtisticSchedule(
  subject: string,
  params: IAquaticArtisticScheduleParams,
): IAquaticArtisticScheduleSchedule {
  const lifted: boolean = params.role === "flyer";
  const bases: readonly [string, string] | undefined = lifted
    ? params.bases
    : undefined;
  if (
    lifted &&
    (bases === undefined || bases[0] === bases[1] || bases.includes(subject))
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "bases",
      value: bases ?? null,
      reason: "an assisted flyer needs two distinct supporting swimmers",
      fix: "name two other performers as the flyer's left and right bases",
    });
  const assisted: boolean = lifted || params.role === "base";
  const end: number = AQUATIC_ARTISTIC_SCHEDULE_DURATION;
  const lag: number = 0.35 * (params.ratio ?? 0);
  const vertical: number = 1.35 + lag;
  const high: number = 2.3 + lag;
  const back: number = 3.15 + lag;
  const gripStart: number = high - 0.14;
  const gripEnd: number = high + 0.14;
  const inGrip: number = gripStart / end;
  const outOfGrip: number = gripEnd / end;
  return {
    bases,
    lag,
    vertical,
    high,
    back,
    gripStart,
    gripEnd,
    events: [
      { name: "flatScull", time: 0 },
      { name: "supportScull", time: vertical },
      ...(assisted ? [{ name: "supportAcquire", time: inGrip * end }] : []),
      { name: "figure", time: high },
      ...(assisted ? [{ name: "supportRelease", time: outOfGrip * end }] : []),
      { name: "return", time: back },
      { name: "relax", time: end },
    ],
    contacts:
      bases === undefined
        ? []
        : (["left", "right"] as const).map(
            (
              side: AutoMovieHumanSide,
              i: number,
            ): IAutoMovieMotionHumanContactWindow => ({
              part: `${side}Foot`,
              kind: "bear",
              start: inGrip,
              end: outOfGrip,
              support: {
                kind: "person",
                subject: bases[i]!,
                region: side === "left" ? "palmRight" : "palmLeft",
              },
            }),
          ),
  };
}
