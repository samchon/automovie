/** Swap a point between Human's frame and the canonical one. */
export function humanCanonicalBodyFlip(
  p: readonly number[],
): [number, number, number] {
  return [p[2]!, p[1]!, p[0]!];
}
