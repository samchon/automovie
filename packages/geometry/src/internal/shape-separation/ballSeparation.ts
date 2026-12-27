/**
 * Signed distance between two balls given their centre distance and radii.
 *
 * Near contact the larger radius is within a factor of two of the centre
 * distance. Subtracting it first is then exact, including when adding the
 * two radii would round away the entire gap. At a deep overlap or a wide
 * separation, recover the low parts of both subtractions by FastTwoSum.
 */
export function ballSeparation(distance: number, a: number, b: number): number {
  const large = Math.max(a, b);
  const small = Math.min(a, b);
  const first = distance - large;
  const gap = first - small;
  // An unbounded overlap has no representable low part.
  if (gap === -Infinity || distance === Infinity) return gap;
  const low = distance >= large ? (distance - first) - large : distance - (large + first);
  if (low === 0) return gap;
  const tail = Math.abs(first) >= small ? (first - gap) - small : first - (small + gap);
  return gap + (low + tail);
}
