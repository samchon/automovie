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
export function groupBreaches(
  gaps: readonly IKeptGap[],
  now: ILook,
): ReadonlyMap<ILook, readonly IBreach[]> {
  const groups: Map<ILook, IBreach[]> = new Map();
  const byLook = new Map<ILook, Map<string, IClearance[]>>();
  function leastOf(gap: IKeptGap, look: ILook): number {
    let byPair = byLook.get(look);
    if (!byPair) {
      byPair = new Map();
      byLook.set(look, byPair);
      for (const { clearance, away } of look.measured) {
        if (!away || clearance.answer !== "below") continue;
        const key = pairOf(clearance);
        const known = byPair.get(key);
        if (known) known.push(clearance);
        else byPair.set(key, [clearance]);
      }
    }
    let least = Infinity;
    for (const one of byPair.get(pairOf(gap)) ?? [])
      if (overlapInTime(one.interval, gap.interval))
        least = Math.min(least, one.least ?? one.gap);
    return least;
  }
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

type IClearance = AutoMovieKinematicsClearanceMeasuring.IMeasured["clearance"];

/** A later law on the same links does not decide whether this one is breached. */
function pairOf(
  { statement, a, b }: Pick<IKeptGap, "statement" | "a" | "b">,
): string {
  return `${statement} ${a.body} ${a.link} ${b.body} ${b.link}`;
}
