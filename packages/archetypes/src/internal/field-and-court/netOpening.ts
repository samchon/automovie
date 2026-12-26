/**
 * The share of a net's face that lies open between square meshes.
 *
 * @param size The width of a mesh, from twine to twine, and of its twine, metres.
 */
export function netOpening({ pitch, twine }: {
  readonly pitch: number;
  readonly twine: number;
}): number {
  const open: number = 1 - twine / pitch;
  return open * open;
}
