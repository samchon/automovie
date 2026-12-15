/**
 * Make the selector that returns a branch's prepared performance for a source
 * time and edit occurrence: the original before the anchor's entry or before
 * the branch starts, and the branch from then on.
 *
 * @param props The anchor's entry, the branch's start in source seconds and the
 *   two prepared performances.
 * @returns The selector; its entry defaults to the anchor's.
 */
export function selectMotionTakePerformance<Performance>(props: {
  entry: number;
  branchStart: number;
  source: Performance;
  branch: Performance;
}): (seconds: number, entry?: number) => Performance {
  return (seconds: number, entry: number = props.entry): Performance =>
    entry < props.entry || seconds < props.branchStart
      ? props.source
      : props.branch;
}
