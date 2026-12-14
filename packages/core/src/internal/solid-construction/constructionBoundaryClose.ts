/*
 * Permit only binary64 evaluation noise, independently of tessellation or a fit
 * budget.
 */
export function constructionBoundaryClose(a: number, b: number): boolean {
  return (
    Math.abs(a - b) <=
    32 * Number.EPSILON * Math.max(1, Math.abs(a), Math.abs(b))
  );
}
