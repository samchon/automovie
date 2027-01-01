import type { AutoMovieArchetypeShot } from "../../../templates/sport/equipment/AutoMovieArchetypeShot";
import type { IAutoMovieModelBand } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { SHOT_SOURCE } from "./SHOT_SOURCE";

export const SHOT_BANDS: Readonly<Record<AutoMovieArchetypeShot.Kind, Readonly<Partial<Record<AutoMovieArchetypeShot.Dimension, IAutoMovieModelBand>>>>> = {
  men: { diameter: AutoMovieArchetypeDraw.band("m", 0.11, 0.13, SHOT_SOURCE) },
  women: { diameter: AutoMovieArchetypeDraw.band("m", 0.095, 0.11, SHOT_SOURCE) },
};
