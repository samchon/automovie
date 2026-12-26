import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_BROW_LANDMARKS } from "./HUMAN_BROW_LANDMARKS";

/**
 * Stations of the average face's brow over the corners of one eye.
 *
 * The average face is scaled and raised until its corners lie closest to the given ones,
 * by least squares. Two mirrored sides leave no turn and no sideways shift. The middles of
 * its five brow pairs then give the stations, modulated continuously by craniofacial
 * robustness: higher gracile lateral-third arch at 0, and lower, straighter supraorbital
 * brow (~3.2 mm lower with 55% flatter arch) at 1.
 *
 * @reference [charbaby](https://github.com/directed-games/charbaby): the middle of five
 *   landmark pairs. It reads them from a fitted face
 * @reference Westmore (1983); Farkas (1994): dimorphic supraorbital brow elevation and arch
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
  const robust: number = AutoMovieGeometryMath.clamp(robustness, 0, 1);
  const headY: number = (edges[0]![0][1] + edges[0]![1][1]) / 2;
  const drop: number = SUPRAORBITAL_DROP_CM * robust;
  const archKeep: number = 1 - ARCH_FLATTEN * robust;
  return edges.map(
    ([lower, upper]: (typeof edges)[number]): [number, number] => {
      const midY: number = (lower[1] + upper[1]) / 2;
      const shapedY: number = headY - drop + (midY - headY) * archKeep;
      return [
        scale * (lower[0] + upper[0]) / 2,
        to + scale * (shapedY - from),
      ];
    },
  );
}

/** Male supraorbital brow sits ~3.2 mm lower than female at canonical scale (cm). */
const SUPRAORBITAL_DROP_CM: number = 0.32;

/** Male brow arch flattens by 55% relative to the female lateral-third peak while keeping a positive tail. */
const ARCH_FLATTEN: number = 0.55;
