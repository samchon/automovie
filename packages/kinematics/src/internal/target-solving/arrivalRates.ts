/**
 * End rates of a cubic with a given departure rate and an acceleration bound.
 *
 * With displacement w in T seconds, initial rate r and final rate v, the
 * endpoint accelerations times T² are 6w − (4r + 2v)T and (2r + 4v)T − 6w.
 * Acceleration is affine, so the two endpoint tests cover the entire cubic.
 * An empty intersection gives no choice which can meet both ends. The
 * resulting violation must still be reported by the movement checks.
 */
export function arrivalRates(
  way: number,
  seconds: number,
  leaves: number | null,
  acceleration: number,
): readonly [number, number] | null {
  if (seconds <= 0 || acceleration === Infinity) return null;
  const room = acceleration * seconds * seconds;
  // An unpaced approach may still choose a later departure. Preserve
  // its rest-to-rest eligibility condition.
  if (leaves === null && 6 * Math.abs(way) > room) return null;
  const start = (leaves ?? 0) * seconds;
  const last = 6 * (way - start / 3);
  const first = 6 * way - 4 * start;
  const least = Math.max(
    (last - room) / (4 * seconds),
    (first - room) / (2 * seconds),
  );
  const most = Math.min(
    (last + room) / (4 * seconds),
    (first + room) / (2 * seconds),
  );
  return least <= most ? [least, most] : null;
}
