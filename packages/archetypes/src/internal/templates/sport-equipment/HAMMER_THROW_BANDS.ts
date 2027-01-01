import type { AutoMovieArchetypeHammerThrow } from "../../../templates/sport/equipment/AutoMovieArchetypeHammerThrow";
import type { IAutoMovieModelBand } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { HAMMER_THROW_SOURCE } from "./HAMMER_THROW_SOURCE";

export const HAMMER_THROW_BANDS: Readonly<Record<AutoMovieArchetypeHammerThrow.Kind, Readonly<Partial<Record<AutoMovieArchetypeHammerThrow.Dimension, IAutoMovieModelBand>>>>> = {
  men: { diameter: AutoMovieArchetypeDraw.band("m", 0.11, 0.13, HAMMER_THROW_SOURCE) },
  women: { diameter: AutoMovieArchetypeDraw.band("m", 0.095, 0.11, HAMMER_THROW_SOURCE) },
};
