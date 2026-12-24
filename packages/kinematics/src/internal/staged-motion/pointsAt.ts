/** Whether a number names one of `count` members. */
export function pointsAt(value: number, count: number): boolean {
  return value >= 0 && value < count && Math.trunc(value) === value;
}
