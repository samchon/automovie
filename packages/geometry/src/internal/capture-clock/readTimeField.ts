/**
 * Accept an old spelling when the new one is absent. Both spellings must
 * identify the same instant when recorded together.
 */
export function readTimeField(
  current: unknown,
  legacy: unknown,
): number | null {
  if (current === undefined) return typeof legacy === "number" ? legacy : null;
  return typeof current === "number" &&
    (legacy === undefined || legacy === current)
    ? current
    : null;
}
