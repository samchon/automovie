import type { AutoMovieArchetypeViolin } from "../../../templates/music/AutoMovieArchetypeViolin";
import type { IAutoMovieModelValue } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { VIOLIN_SOURCE } from "./VIOLIN_SOURCE";
import { VIOLIN_LUTHIER_SOURCE } from "./VIOLIN_LUTHIER_SOURCE";

export const VIOLIN_BANDS: Readonly<Partial<Record<AutoMovieArchetypeViolin.Dimension, IAutoMovieModelValue>>> = {
  bodyLength: AutoMovieArchetypeDraw.value("m", 0.355, VIOLIN_SOURCE),
  scale: AutoMovieArchetypeDraw.value("m", 0.327, VIOLIN_SOURCE),
  neck: AutoMovieArchetypeDraw.value("m", 0.138, VIOLIN_SOURCE),
  upperBout: AutoMovieArchetypeDraw.value("m", 0.168, VIOLIN_SOURCE),
  waist: AutoMovieArchetypeDraw.value("m", 0.116, VIOLIN_SOURCE),
  lowerBout: AutoMovieArchetypeDraw.value("m", 0.206, VIOLIN_SOURCE),
  rib: AutoMovieArchetypeDraw.value("m", 0.03, VIOLIN_LUTHIER_SOURCE),
  neckThickness: AutoMovieArchetypeDraw.value("m", 0.0195, VIOLIN_LUTHIER_SOURCE),
  fingerboard: AutoMovieArchetypeDraw.value("m", 0.0245, VIOLIN_LUTHIER_SOURCE),
  nutSpacing: AutoMovieArchetypeDraw.value("m", 0.0165, VIOLIN_LUTHIER_SOURCE),
  bridgeSpacing: AutoMovieArchetypeDraw.value("m", 0.034, VIOLIN_LUTHIER_SOURCE),
  bridgeHeight: AutoMovieArchetypeDraw.value("m", 0.033, VIOLIN_LUTHIER_SOURCE),
};
