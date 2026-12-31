import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeSpringboard } from "../../../../templates/gym/AutoMovieArchetypeSpringboard";

/**
 * What the figures come from.
 */
const SPRINGBOARD_FIG_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "FIG Apparatus Norms (2023), MAG 14 §1.2, §1.3 and §2",
  address: "https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms.pdf#page=47",
  reads: "120 cm long, 60 cm wide and 20 cm high within 1 cm, the run-up edge 3 cm high within 5 mm, an arch of 3.5 cm within 5 mm that is level from 75 to 95 cm behind that edge",
};

/** The band of each springboard dimension. */
export const SPRINGBOARD_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeSpringboard.Dimension, IAutoMovieModelBand>>
> = {
  length: AutoMovieArchetypeDraw.band("m", 1.19, 1.21, SPRINGBOARD_FIG_SOURCE),
  width: AutoMovieArchetypeDraw.band("m", 0.59, 0.61, SPRINGBOARD_FIG_SOURCE),
  height: AutoMovieArchetypeDraw.band("m", 0.19, 0.21, SPRINGBOARD_FIG_SOURCE),
  front: AutoMovieArchetypeDraw.band("m", 0.025, 0.035, SPRINGBOARD_FIG_SOURCE),
  crest: AutoMovieArchetypeDraw.band("m", 0.75, 0.95, SPRINGBOARD_FIG_SOURCE),
  arch: AutoMovieArchetypeDraw.band("m", 0.03, 0.04, SPRINGBOARD_FIG_SOURCE),
};
