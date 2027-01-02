import type { AutoMovieArchetypeJavelin } from "../../../templates/sport/equipment/AutoMovieArchetypeJavelin";
import type { IAutoMovieModelBand } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { JAVELIN_SOURCE } from "./JAVELIN_SOURCE";

export const JAVELIN_BANDS: Readonly<Record<AutoMovieArchetypeJavelin.Kind, Readonly<Partial<Record<AutoMovieArchetypeJavelin.Dimension, IAutoMovieModelBand>>>>> = {
  men: {
    length: AutoMovieArchetypeDraw.band("m", 2.6, 2.7, JAVELIN_SOURCE),
    diameter: AutoMovieArchetypeDraw.band("m", 0.025, 0.03, JAVELIN_SOURCE),
    balance: AutoMovieArchetypeDraw.band("m", 0.9, 1.06, JAVELIN_SOURCE),
  },
  women: {
    length: AutoMovieArchetypeDraw.band("m", 2.2, 2.3, JAVELIN_SOURCE),
    diameter: AutoMovieArchetypeDraw.band("m", 0.02, 0.025, JAVELIN_SOURCE),
    balance: AutoMovieArchetypeDraw.band("m", 0.8, 0.92, JAVELIN_SOURCE),
  },
};
