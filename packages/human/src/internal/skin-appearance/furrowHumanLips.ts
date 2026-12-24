import { noiseHumanIris } from "./noiseHumanIris";

/**
 * Height of the vermilion's furrows at a place on the face, metres, zero on the
 * ridges between them and negative inside.
 *
 * A lip is folded by furrows that run from its seam toward its border. They
 * stand unevenly, about a millimetre apart, wander sideways and break off, and
 * finer ones lie between them. A furrow follows the middle value of a smooth
 * noise that is drawn out along the furrow, so none begins or ends abruptly.
 *
 * ESTIMATE: spacing, length and depth.
 *
 * @param across Arc across the face, millimetres.
 * @param up Rest height, millimetres.
 * @param seed Pattern, an unsigned 32-bit integer.
 */
export function furrowHumanLips(across: number, up: number, seed: number): number {
  const bent: number = across + 1.6 * noiseHumanIris(across / 6, up / 4, seed + 3);
  return -DEPTH * (
    valley(noiseHumanIris(bent / 1.3, up / 7, seed)) +
    0.4 * valley(noiseHumanIris(bent / 0.62, up / 3.5, seed + 1))
  );
}

/** One where a noise passes its middle value, falling to zero on both sides. */
function valley(noise: number): number {
  const near: number = 1 - Math.abs(2 * noise - 1);
  return near * near * near * near;
}

/** ESTIMATE: depth of a main furrow, metres. */
const DEPTH: number = 0.00007;
