/** A sided rate at either endpoint can read the adjacent phase. */
export function intersectsCuts(cuts: readonly number[], start: number, end: number): boolean {
  let lower: number = 0;
  let upper: number = cuts.length;
  while (lower < upper) {
    const middle: number = Math.floor((lower + upper) / 2);
    if (cuts[middle]! < start) lower = middle + 1;
    else upper = middle;
  }
  return lower < cuts.length && cuts[lower]! <= end;
}
