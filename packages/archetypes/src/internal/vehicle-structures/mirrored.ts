
/** A range stated outward from the centre plane, on the side of `sign`. */
export function mirrored(
  sign: -1 | 1,
  inner: number,
  outer: number,
): [number, number] {
  return sign > 0
    ? [inner, outer]
    : [-outer, -inner];
}
