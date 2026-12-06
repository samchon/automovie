/**
 * One gaze axis split: the first part's share up to `first` either way, then
 * the next part's up to its limit on that side.
 */
export function prepareSplitShare(
  first: number,
  limitPositive: number,
  limitNegative: number,
): (total: number) => [number, number] {
  return (total: number): [number, number] => {
    const lead: number = Math.sign(total) * Math.min(Math.abs(total), first);
    const rest: number = total - lead;
    const next: number =
      rest >= 0
        ? Math.min(rest, limitPositive)
        : Math.max(rest, -limitNegative);
    return [lead, next];
  };
}
