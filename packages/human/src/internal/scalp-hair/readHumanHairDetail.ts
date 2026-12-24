import type { IHumanHairDetail } from "./IHumanHairDetail";

/**
 * Read a cut's level of detail at a camera distance.
 *
 * Between 1 and 5 metres the drawn share falls linearly to a half while the fibre
 * width doubles.
 *
 * @reference TressFX src/TressFX/TressFXHairObject.cpp, lines 465 to 479, at
 *   ba0bdacd (MIT), ported with the defaults of its TressFXSettings.h, where the
 *   law is off. Its sample measures the distance to the world origin and not to
 *   the head.
 *
 * @param distance Camera distance, metres.
 */
export function readHumanHairDetail(distance: number): IHumanHairDetail {
  if (distance >= 0) {
    const ratio: number = Math.min(
      1,
      Math.max(0, (distance - START) / (END - START)),
    );
    return {
      density: 1 + ratio * (DENSITY - 1),
      width: 1 + ratio * (WIDTH - 1),
    };
  }
  throw new RangeError(`Expected a camera distance, got ${distance}.`);
}
/** Distances in metres over which detail falls, and the guides and width left. */
const START: number = 1;
const END: number = 5;
const DENSITY: number = 0.5;

const WIDTH: number = 2;
