import type { IFault } from "./IFault";

/** Make one of the faults that follow each other without a gap, with the greatest miss among them. */
export function joinFaults(faults: readonly IFault[]): IFault[] {
  const joined: IFault[] = [];
  for (const fault of faults) {
    const before: IFault | undefined = joined.at(-1);
    if (before === undefined || before.interval.end < fault.interval.start) joined.push(fault);
    else
      joined[joined.length - 1] = {
        ...(fault.weight > before.weight ? fault : before),
        interval: { start: before.interval.start, end: Math.max(before.interval.end, fault.interval.end) },
      };
  }
  return joined;
}
