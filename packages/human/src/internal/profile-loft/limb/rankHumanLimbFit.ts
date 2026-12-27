/** Order trials of one skin by their errors in units of each measure's own budget. */
export function rankHumanLimbFit(
  offsets: readonly number[],
  previous?: rankHumanLimbFit.IRank,
): rankHumanLimbFit.IRank {
  const worst: number = Math.max(...offsets);
  const within: boolean = worst <= 1;
  const settled: boolean = worst <= 0.1;
  // A smaller sum must not replace a fit inside every budget with one that misses a tape.
  // If a tape is impossible, the sum distinguishes improvements on the others.
  const total: number = offsets.reduce((sum, offset) => sum + offset, 0);
  if (
    !settled &&
    previous &&
    (within !== previous.within ? previous.within : total >= previous.total)
  )
    return previous;
  return { within, settled, total };
}

export namespace rankHumanLimbFit {
  export interface IRank {
    readonly within: boolean;
    readonly settled: boolean;
    readonly total: number;
  }
}
