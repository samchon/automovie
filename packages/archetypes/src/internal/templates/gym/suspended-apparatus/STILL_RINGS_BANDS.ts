import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeStillRings } from "../../../../templates/gym/AutoMovieArchetypeStillRings";

/**
 * World Gymnastics apparatus norms for the rings, MAG 3.
 */
const STILL_RINGS_NORMS_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "World Gymnastics Apparatus Norms, MAG 3 §2",
  address: "https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms.pdf",
};

/** The still rings' official dimensional bands. */
export const STILL_RINGS_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeStillRings.Dimension, IAutoMovieModelBand>>
> = {
  opening: AutoMovieArchetypeDraw.band("m", 0.179, 0.181, STILL_RINGS_NORMS_SOURCE),
  diameter: AutoMovieArchetypeDraw.band("m", 
    0.027,
    0.029,
    STILL_RINGS_NORMS_SOURCE,
  ),
  innerHeight: AutoMovieArchetypeDraw.band("m", 
    2.895,
    2.905,
    STILL_RINGS_NORMS_SOURCE,
  ),
  // Retain the official pivot-height tolerance for every permitted inner height.
  suspension: AutoMovieArchetypeDraw.band("m", 
    2.995,
    3.005,
    STILL_RINGS_NORMS_SOURCE,
  ),
  spacing: AutoMovieArchetypeDraw.band("m", 0.495, 0.505, STILL_RINGS_NORMS_SOURCE),
  strapLength: AutoMovieArchetypeDraw.band("m", 
    0.69,
    0.71,
    STILL_RINGS_NORMS_SOURCE,
  ),
  strapWidth: AutoMovieArchetypeDraw.band("m", 
    0.03,
    0.05,
    STILL_RINGS_NORMS_SOURCE,
  ),
};
