/** Whether two lists hold the same numbers. */
export function equalNumbers(a: Float64Array, b: Float64Array): boolean {
  return a === b ||
    (a.length === b.length &&
    a.every((value, index) => value === b[index]!));
}
