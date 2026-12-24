import type { IAutoMovieResolvedPart } from "@automovie/interface";

/**
 * List numbered roots and coordinates by body, in the order of the bodies.
 *
 * @param roots Number of the root of each body, and one more number behind them.
 */
export function listUnknowns(numbers: ReadonlySet<number>, roots: Int32Array): readonly IAutoMovieResolvedPart.IUnknown[] {
  const rising: readonly number[] = [...numbers].sort((a: number, b: number): number => a - b);
  const unknowns: IAutoMovieResolvedPart.IUnknown[] = [];
  for (let body: number = 0; body + 1 < roots.length; ++body) {
    const root: number = roots[body]!;
    const own: readonly number[] = rising.filter((number: number): boolean => number > root && number < roots[body + 1]!);
    if (own.length > 0 || numbers.has(root))
      unknowns.push({ body, root: numbers.has(root), coordinates: Int32Array.from(own, (number: number): number => number - root - 1) });
  }
  return unknowns;
}
