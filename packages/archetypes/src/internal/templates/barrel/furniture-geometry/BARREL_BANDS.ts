import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBarrel } from "../../../../templates/furniture/AutoMovieArchetypeBarrel";

const DRUM: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Pipeline Packaging, 55 gallon tight head steel drum DWG20459",
      address: "https://images.salsify.com/image/upload/s--qux83p23--/qul3km981gfsrgolci19.pdf",
      reads: "diameter 22.5 in, outside height 34.75 in, 38.4 lb",
    },
    {
      type: "web",
      title: "Pipeline Packaging, 55 gallon open head steel drum DWG20443",
      address: "https://images.salsify.com/image/upload/s--Va7JVN6o--/zemdshut43rl5xcftlfj.pdf",
      reads: "diameter 22 1/2 in, outside height 35 1/4 in, 43 lb",
    },
  ],
};
const KEG: IAutoMovieModelSource = {
  type: "web",
  title: "KegLand 50 L DIN keg drawing KL09485",
  address: "https://www.kegland.com.au/cdn/shop/files/KL09485_-_50L_DIN_KegLand_1.8mm.pdf",
  reads: "381 +/- 2 mm across the rolling rings, 600 +/- 3 mm high",
};

/**
 * The steel drum's fixed diameter and the keg's diameter, height
 * ranges.
 */
export const BARREL_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBarrel.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBarrel.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
    >
  >
> = {
  steelDrum: {
    diameter: AutoMovieArchetypeDraw.value(
      "m",
      22.5 * AutoMovieArchetypeUnits.INCH,
      DRUM,
    ),
  },
  keg: {
    diameter: AutoMovieArchetypeDraw.band("m", 0.379, 0.383, KEG),
    height: AutoMovieArchetypeDraw.band("m", 0.597, 0.603, KEG),
  },
};
