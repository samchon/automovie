/** Some seconds of an interval, evenly apart, without its ends. */
export function within(start: number, end: number, count: number): readonly number[] {
  return Array.from({ length: count }, (_, index) => start + ((index + 1) * (end - start)) / (count + 1));
}
