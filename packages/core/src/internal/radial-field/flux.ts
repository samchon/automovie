/*
 * Radial divergence primitive inside the support, polynomial in squared radius.
 */
export function flux(
  s: number,
  q0: number,
  radius2: number,
  power: 2 | 3,
): number {
  const t: number = s / radius2;
  return power === 2
    ? (q0 * q0) / 2 - (q0 * t) / 2 + (t * t) / 6
    : (q0 * q0 * q0) / 2 -
        (3 * q0 * q0 * t) / 4 +
        (q0 * t * t) / 2 -
        (t * t * t) / 8;
}
