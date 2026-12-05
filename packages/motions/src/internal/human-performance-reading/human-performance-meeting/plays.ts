/**
 * Whether two casts in one order are the same.
 */
export function plays(a: readonly string[], b: readonly string[]): boolean {
  return (
    a.length === b.length &&
    a.every((subject: string, i: number): boolean => subject === b[i])
  );
}
