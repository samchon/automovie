import type { IAutoMovieRigChannel } from "@automovie/interface";

/**
 * How far the breastbone is pressed toward the spine, metres, from 0 at rest.
 *
 * No link moves by it. The drawing of the chest gives way, as under the hands of someone
 * who resuscitates.
 *
 * @param ahead How far each corner of the chest lies ahead, metres.
 * @param stride Width of a row ending in the forward coordinate.
 */
export function chestChannel(ahead: ArrayLike<number>, stride: 1 | 3 = 1): IAutoMovieRigChannel {
  let least = Infinity;
  let most = -Infinity;
  for (let i = stride - 1; i < ahead.length; i += stride) {
    least = Math.min(least, ahead[i]!);
    most = Math.max(most, ahead[i]!);
  }
  return {
    id: "compression",
    unit: "m",
    range: {
      least: 0,
      most: PRESSED * (most - least),
    },
    rest: 0,
  };
}

/**
 * Greatest share of the chest's depth by which a resuscitated adult is pressed in.
 *
 * Tomograms of adults gave a depth of 253 mm for men and 235 mm for women. The compressions
 * of 40 to 50 mm that are done on them are up to 19.8 % and 21.3 % of it. Deeper ones are
 * not covered, and a child's chest is assumed to yield by the same share.
 *
 * @reference Pickard, Darby and Soar, "Radiological assessment of the adult chest:
 *   Implications for chest compressions", Resuscitation 71(3), 2006, 387-390.
 */
const PRESSED: number = 50 / 235;
