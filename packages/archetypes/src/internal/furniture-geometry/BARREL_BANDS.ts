import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBarrel } from "../../models/furniture/AutoMovieArchetypeBarrel";

const DRUM: string =
  "Pipeline Packaging 55 gallon steel drums: DWG20459 tight head, diameter 22.5 in, outside height 34.75 in, 38.4 lb (https://images.salsify.com/image/upload/s--qux83p23--/qul3km981gfsrgolci19.pdf); DWG20443 open head, diameter 22 1/2 in, outside height 35 1/4 in, 43 lb (https://images.salsify.com/image/upload/s--Va7JVN6o--/zemdshut43rl5xcftlfj.pdf)";
const KEG: string =
  "KegLand 50 L DIN keg drawing KL09485: 381 +/- 2 mm across the rolling rings, 600 +/- 3 mm high (https://www.kegland.com.au/cdn/shop/files/KL09485_-_50L_DIN_KegLand_1.8mm.pdf)";
const KEG_MASS: string =
  "50 L DIN kegs 11.2 to 12.1 kg empty (Czech Mini Breweries, Rotzmeier), as search results give the makers' listings; not read";

/**
 * The steel drum's fixed diameter and the keg's diameter, height and mass
 * ranges.
 */
export const BARREL_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBarrel.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBarrel.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  steelDrum: {
    diameter: AutoMovieArchetypeBand.metres(
      22.5 * AutoMovieArchetypeUnits.INCH,
      22.5 * AutoMovieArchetypeUnits.INCH,
      DRUM,
    ),
  },
  keg: {
    diameter: AutoMovieArchetypeBand.metres(0.379, 0.383, KEG),
    height: AutoMovieArchetypeBand.metres(0.597, 0.603, KEG),
    mass: AutoMovieArchetypeBand.of("kg", 11.2, 12.1, KEG_MASS, true),
  },
};
