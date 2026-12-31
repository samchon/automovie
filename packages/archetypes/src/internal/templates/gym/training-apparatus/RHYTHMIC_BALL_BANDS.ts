import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";

/**
 * The permissible diameter and minimum mass of a rhythmic ball.
 */
const RHYTHMIC_BALL_NORMS_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "World Gymnastics Apparatus Norms, RG 4",
  address: "https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms.pdf",
};

/** The band of each rhythmic gymnastics ball dimension. */
export const RHYTHMIC_BALL_BANDS: Readonly<
  Record<"diameter", IAutoMovieModelBand>
> = {
  diameter: AutoMovieArchetypeDraw.band("m", 0.18, 0.2, RHYTHMIC_BALL_NORMS_SOURCE),
};
