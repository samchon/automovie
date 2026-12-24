import { HUMAN_BROW_LANDMARKS } from "./HUMAN_BROW_LANDMARKS";

/**
 * Stations of the average face's brow over the corners of one eye.
 *
 * The average face is scaled and raised until its corners lie closest to the given ones,
 * by least squares. Two mirrored sides leave no turn and no sideways shift. The middles of
 * its five brow pairs then give the stations.
 *
 * @reference charbaby blender/brow_attachment.py at 047e164d (MIT), `brow_layout`: the
 *   middle of five landmark pairs. It reads them from a fitted face.
 *
 * @param inner Distance from the midline and height of the inner corner, in any unit.
 * @param outer The same of the outer corner.
 * @returns Distance from the midline and height in that unit, the nose end first.
 */
export function spanHumanBrow(
  inner: readonly [number, number], outer: readonly [number, number],
): [number, number][] {
  const { canthi, edges }: typeof HUMAN_BROW_LANDMARKS = HUMAN_BROW_LANDMARKS;
  const from: number = (canthi[0][1] + canthi[1][1]) / 2;
  const to: number = (inner[1] + outer[1]) / 2;
  let shared: number = 0;
  let size: number = 0;
  [inner, outer].forEach(
    (corner: readonly [number, number], k: number): void => {
      const [lateral, height]: readonly [number, number] = canthi[k as 0 | 1];
      shared += lateral * corner[0] + (height - from) * (corner[1] - to);
      size += lateral * lateral + (height - from) * (height - from);
    },
  );
  const scale: number = shared / size;
  return edges.map(
    ([lower, upper]: (typeof edges)[number]): [number, number] => [
      scale * (lower[0] + upper[0]) / 2,
      to + scale * ((lower[1] + upper[1]) / 2 - from),
    ],
  );
}
