/**
 * Certify a previously unresolved glove joint interval by subdivision.
 *
 * Each child must pass the same full interval bound as the parent.
 * Isolated instants can disprove a span, never certify a moving one.
 * Limit the extra work to 64 splits per joint and reject on exhaustion.
 */
export function refineGloveRange(
  bound: (start: number, end: number) => boolean,
  start: number,
  end: number,
): boolean {
  if (!bound(start, start) || !bound(end, end)) return false;
  let remaining: number = 64;
  function split(left: number, right: number): boolean {
    const middle: number = left + (right - left) / 2;
    if (remaining === 0 || middle <= left || right <= middle) return false;
    --remaining;
    if (!bound(middle, middle)) return false;
    return (bound(left, middle) || split(left, middle)) &&
      (bound(middle, right) || split(middle, right));
  }
  return split(start, end);
}
