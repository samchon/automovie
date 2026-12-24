/**
 * Whether two hairs lie on no opposite sides of any part.
 *
 * A side is a sum of minus one, zero or one for each part, each three times the
 * weight of the next. Zero, behind the end of a part, meets both sides.
 *
 * @param a Side of one hair.
 * @param b Side of the other.
 */
export function meetHumanHairSides(a: number, b: number): boolean {
  let p: number = a;
  let q: number = b;
  while (p !== 0 && q !== 0) {
    const i: number = digit(p);
    const j: number = digit(q);
    if (i * j < 0) return false;
    p = (p - i) / 3;
    q = (q - j) / 3;
  }
  return true;
}

/** Last balanced digit, minus one, zero or one. */
function digit(value: number): number {
  const rest: number = ((value % 3) + 3) % 3;
  return rest === 2 ? -1 : rest;
}
