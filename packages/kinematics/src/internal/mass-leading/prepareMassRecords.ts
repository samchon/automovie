import type { IMovement } from "../leg-solving/IMovement";

/** Keep both records at a handover in their original order, even for a backward request. */
export function prepareMassRecords(masses: IMovement["masses"]) {
  let ordered: boolean | undefined;
  let active: IMovement.IMass[] = [];
  let next = 0;
  let last = -Infinity;
  return (second: number): readonly IMovement.IMass[] => {
    ordered ??= masses.every((one, index) =>
      index === 0 || masses[index - 1]!.interval.start <= one.interval.start);
    if (!ordered || second < last || !Number.isFinite(second))
      return masses.filter(({ interval }) => interval.start <= second && second <= interval.end);
    if (second === last) return active;
    last = second;
    active = active.filter(({ interval }) => second <= interval.end);
    while (next < masses.length && masses[next]!.interval.start <= second) {
      const one = masses[next++]!;
      if (second <= one.interval.end) active.push(one);
    }
    return active;
  };
}
