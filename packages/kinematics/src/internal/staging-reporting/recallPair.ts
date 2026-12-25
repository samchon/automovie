import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPairLaw } from "./IPairLaw";
import type { IPairReading } from "./IPairReading";
import type { ISolidUnit } from "./ISolidUnit";

/**
 * Take what the last check of the same movement read of two links under one law.
 *
 * The check has an entry for each pair that came near enough to be read, and more than one for a
 * pair that broke its law. What none of them calls broken or untested was kept.
 *
 * @returns `null` where the check has read nothing of them, so that they have to be read.
 */
export function recallPair(
  measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[],
  { gap, statement }: IPairLaw,
  one: ISolidUnit,
  other: ISolidUnit,
  { start, end }: IAutoMovieMotionInterval,
): readonly IPairReading[] | null {
  if (measured.length === 0) return null;
  const isOf = (
    link: { readonly body: number; readonly link: number },
    unit: ISolidUnit,
  ): boolean => link.body === unit.body && link.link === unit.link;
  const own = measured.filter(
    ({ clearance: { a, b, ...asked } }) =>
      asked.gap === gap &&
      asked.statement === statement &&
      ((isOf(a, one) && isOf(b, other)) || (isOf(a, other) && isOf(b, one))),
  );
  if (own.length === 0) return null;
  return own.flatMap(({ clearance }): readonly IPairReading[] => {
    const { answer, interval, least, missing, worst } = clearance;
    const during: IAutoMovieMotionInterval = {
      start: Math.max(start, interval.start),
      end: Math.min(end, interval.end),
    };
    if (during.start >= during.end) return [];
    if (answer === "below" && least !== null)
      return [{
        interval: during,
        least,
        worst: worst === null
          ? null
          : Math.min(Math.max(worst, during.start), during.end),
        outcome: {
          type: "nearest",
          remains: { value: gap - least, unit: "m" },
          against: [],
        },
      }];
    return answer === "clear"
      ? []
      : [{
          interval: during,
          least: null,
          worst: null,
          outcome: {
            type: "untested",
            missing: missing ?? "a reading of the distance",
          },
        }];
  });
}
