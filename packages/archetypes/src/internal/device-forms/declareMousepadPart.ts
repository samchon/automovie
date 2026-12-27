import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeComputerMouse } from "../../models/props/instrument/AutoMovieArchetypeComputerMouse";
import { MEASURE } from "../authored-measures/MEASURE";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";

/**
 * Density of a cloth face on foam rubber, kg/m³. With it the reference pad has its
 * reference mass.
 */
const CLOTH_ON_FOAM: number = 570;

/** A flat pad for a mouse. */
export function declareMousepadPart(
  params: AutoMovieArchetypeComputerMouse.IPartParams,
  reference: typeof AutoMovieArchetypeComputerMouse.REFERENCE.mousepad,
  build: AutoMovieArchetypeComputerMouse.IBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { padWidth, padDepth, padThickness } = size;
  return declareObjectPart({
    kg,
    pieces: {
      pad: boxPiece([padWidth, padThickness, padDepth], {
        matter: "fabric",
        kgPerM3: CLOTH_ON_FOAM,
        at: [0, MEASURE.times(0.5, padThickness), 0],
        slab: {
          along: "y",
          corner: MEASURE.times(build.corner, padDepth),
          round: MEASURE.times(0.2, padThickness),
        },
      }),
    },
    sites: {
      padTop: {
        at: [0, padThickness, 0],
        surface: { type: "rectangle", width: padWidth, depth: padDepth },
        matter: "fabric",
      },
    },
  });
}
