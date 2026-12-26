import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import type { IBreach } from "./IBreach";
import type { IKeptGap } from "./IKeptGap";

/**
 * Tell in which movement each known pair is too near, and how near.
 *
 * The movement that is handed over counts first. A pair that keeps its gap there was brought near by a
 * correction, so its way is searched on the movement in which that was read. A pair that keeps its gap in both
 * is led nowhere.
 *
 * @param now The look at the movement that is handed over.
 */
export function groupBreaches(gaps: readonly IKeptGap[], now: ILook): ReadonlyMap<ILook, readonly IBreach[]> {
  const groups: Map<ILook, IBreach[]> = new Map();
  for (const gap of gaps)
    for (const look of gap.seen === undefined ? [now] : [now, gap.seen]) {
      const least: number = leastOf(gap, look);
      if (least === Infinity) continue;
      const group: IBreach[] = groups.get(look) ?? [];
      groups.set(look, group);
      group.push({ ...gap, least });
      break;
    }
  return groups;
}

type ILook = NonNullable<IKeptGap["seen"]>;

/** Least distance of a pair in its time where it is too near, metres, or `Infinity` where it never is. */
function leastOf({ a, b, interval }: IKeptGap, { measured }: ILook): number {
  return Math.min(
    ...measured.flatMap(({ clearance: one }: AutoMovieKinematicsClearanceMeasuring.IMeasured): readonly number[] =>
      one.answer === "below" &&
      one.a.body === a.body && one.a.link === a.link && one.b.body === b.body && one.b.link === b.link &&
      overlapInTime(one.interval, interval)
        ? [one.least ?? one.gap]
        : []),
  );
}
