import type { AutoMovieArchetypeDiscus } from "../../../templates/sport/equipment/AutoMovieArchetypeDiscus";
import type { IAutoMovieModelBand } from "@automovie/interface";
import { DISCUS_SHARED } from "./DISCUS_SHARED";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { DISCUS_SOURCE } from "./DISCUS_SOURCE";

export const DISCUS_BANDS: Readonly<Record<AutoMovieArchetypeDiscus.Kind, Readonly<Partial<Record<AutoMovieArchetypeDiscus.Dimension, IAutoMovieModelBand>>>>> = {
  men: { ...DISCUS_SHARED, diameter: AutoMovieArchetypeDraw.band("m", 0.219, 0.221, DISCUS_SOURCE), thickness: AutoMovieArchetypeDraw.band("m", 0.044, 0.046, DISCUS_SOURCE) },
  women: { ...DISCUS_SHARED, diameter: AutoMovieArchetypeDraw.band("m", 0.18, 0.182, DISCUS_SOURCE), thickness: AutoMovieArchetypeDraw.band("m", 0.037, 0.039, DISCUS_SOURCE) },
};
