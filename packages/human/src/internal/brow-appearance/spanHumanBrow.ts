import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_BROW_LANDMARKS } from "./HUMAN_BROW_LANDMARKS";

/**
 * Stations of the average face's brow over the corners of one eye.
 *
 * The average face is scaled and raised until its corners lie closest to the given ones,
 * by least squares. Two mirrored sides leave no turn and no sideways shift. The middle of
 * the brow at each station lies between that of women and that of men, by the robustness
 * of the face.
 *
 * @param inner Distance from the midline and height of the inner corner, in any unit.
 * @param outer The same of the outer corner.
 * @param robustness Craniofacial robustness in `[0, 1]` (0 gracile/female, 1 robust/male).
 * @returns Distance from the midline and height in that unit, the nose end first.
 */
export function spanHumanBrow(
  inner: readonly [number, number],
  outer: readonly [number, number],
  robustness: number = 0,
): [number, number][] {
  const { canthi, stations }: typeof HUMAN_BROW_LANDMARKS = HUMAN_BROW_LANDMARKS;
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
  const robust: number = AutoMovieGeometryMath.clamp(robustness, 0, 1);
  return stations.map((
    { lateral, breadth, above: [women, men] },
  ): [number, number] =>
    [scale * lateral, to + scale * (women + robust * (men - women) + breadth / 2)]);
}
