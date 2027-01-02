import type { AutoMovieArchetypeTap } from "../../../templates/architecture/AutoMovieArchetypeTap";
import type { IAutoMovieModelBand } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { TAP_SOURCE } from "./TAP_SOURCE";

export const TAP_BANDS: Readonly<Record<AutoMovieArchetypeTap.Published, IAutoMovieModelBand>> = {
  height: AutoMovieArchetypeDraw.band("m", 0.146, 0.169, TAP_SOURCE),
  reach: AutoMovieArchetypeDraw.band("m", 0.106, 0.109, TAP_SOURCE),
  outlet: AutoMovieArchetypeDraw.band("m", 0.056, 0.095, TAP_SOURCE),
};
