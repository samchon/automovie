import type { IMassCourse } from "./IMassCourse";
import type { IMassStretch } from "./IMassStretch";

/**
 * Prepare which groups bear one that has no contact of its own.
 *
 * They are those that hold it and are one hold nearer to a contact. So one that is carried by a
 * carried one lays its weight on that one alone.
 *
 * @returns The numbers of the bearers of a group at a second. None for one that stands, or flies.
 */
export function prepareMassBearers(
  courses: readonly (IMassCourse | null)[],
): (group: number, second: number) => readonly number[] {
  const stretchAt = (group: number, second: number): IMassStretch | undefined =>
    courses[group]?.stretches.find(({ begin, end }) => begin <= second && second <= end);
  /** Number of holds up to a contact, infinite where none is reached. */
  const countHolds = (group: number, second: number): number => {
    const seen: Set<number> = new Set([group]);
    let [ring, count]: [readonly number[], number] = [[group], 0];
    while (ring.length) {
      if (ring.some((one) => stretchAt(one, second)?.source.contacts.length)) return count;
      ring = ring.flatMap((one) => stretchAt(one, second)?.holders ?? []).filter((one) => {
        if (seen.has(one)) return false;
        seen.add(one);
        return true;
      });
      ++count;
    }
    return Infinity;
  };
  return (group, second) => {
    const own: IMassStretch | undefined = stretchAt(group, second);
    if (!own || own.source.contacts.length) return [];
    const count: number = countHolds(group, second);
    return own.holders.filter((one) => countHolds(one, second) < count);
  };
}
