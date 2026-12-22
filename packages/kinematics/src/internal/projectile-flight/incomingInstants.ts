/**
 * Two instants before an event for a one-sided slope, null where the clock cannot tell them apart.
 *
 * A one-sided quadratic has truncation O(h^2) and rounding O(epsilon/h). They
 * balance at a cube-root step, confined to the final phase before the event.
 *
 * @param since The start of the phase that leads up to the event.
 * @param opening The first second that the film can show.
 */
export function incomingInstants(
  since: number,
  time: number,
  opening: number,
): { readonly start: number; readonly mid: number } | null {
  const h: number = Math.min((time - since) / 2, Math.cbrt(Number.EPSILON) * Math.max(1, time - since));
  const start: number = time - 2 * h;
  const mid: number = time - h;
  return start < opening || start >= mid || mid >= time ? null : { start, mid };
}
