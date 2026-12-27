import type { IAutoMovieRigChannel } from "@automovie/interface";

import type { IHumanFigure } from "./IHumanFigure";
import { figurePart } from "./figurePart";
import { hullPoints } from "./hullPoints";

/**
 * How far the breastbone is pressed toward the spine, metres, from 0 at rest.
 *
 * No link moves by it. The drawing of the chest gives way, as under the hands of someone
 * who resuscitates.
 */
export function chestChannel(
  solids: IHumanFigure["solids"],
): IAutoMovieRigChannel {
  const ahead: readonly number[] = hullPoints(figurePart(solids, "chest"))
    .map(({ z }) => z);
  return {
    id: "compression",
    unit: "m",
    range: {
      least: 0,
      most: PRESSED * (Math.max(...ahead) - Math.min(...ahead)),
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
