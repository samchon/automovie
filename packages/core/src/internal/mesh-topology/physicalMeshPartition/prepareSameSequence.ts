/**
 * Prepare whether a list holds the same elements in the same order.
 * Parameter expected: The list to compare against.
 * Returns: Whether a list equals it element by element under `===`.
 */
export function prepareSameSequence<T>(
  expected: readonly T[],
): (actual: readonly T[]) => boolean {
  return (actual: readonly T[]): boolean => {
    let equal: boolean = expected.length === actual.length;
    for (let index: number = 0; equal && index < expected.length; index++)
      equal = expected[index] === actual[index];
    return equal;
  };
}
