/** Multiply two bounds that are not below 0. One of 0 leaves nothing, also of something that has no bound. */
export function spreadTimes(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : a * b;
}
