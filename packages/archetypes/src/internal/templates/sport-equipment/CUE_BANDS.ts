import type { AutoMovieArchetypeCue } from "../../../templates/sport/equipment/AutoMovieArchetypeCue";
import type { IAutoMovieModelBand } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { CUE_WEIGHT_SOURCE } from "./CUE_WEIGHT_SOURCE";

export const CUE_BANDS: Readonly<Partial<Record<Exclude<AutoMovieArchetypeCue.Dimension, "butt" | "tip">, IAutoMovieModelBand>>> = {
  mass: AutoMovieArchetypeDraw.band("kg", 18 * AutoMovieArchetypeUnits.OUNCE, 21 * AutoMovieArchetypeUnits.OUNCE, CUE_WEIGHT_SOURCE),
};
