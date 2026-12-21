/** Length of the ordered prefix that has started at this one-sided instant. */
export function enteredCount<T>(
  rows: readonly T[],
  start: (row: T) => number,
  second: number,
  left: boolean,
): number {
  let low = 0, high = rows.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    const time = start(rows[mid]!);
    if (time < second || (!left && time === second)) low = mid + 1;
    else high = mid;
  }
  return low;
}
