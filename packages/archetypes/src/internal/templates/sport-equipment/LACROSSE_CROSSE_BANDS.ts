import type { AutoMovieArchetypeLacrosseCrosse } from "../../../templates/sport/equipment/AutoMovieArchetypeLacrosseCrosse";
import type { IAutoMovieModelBand } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { LACROSSE_CROSSE_SOURCE } from "./LACROSSE_CROSSE_SOURCE";

export const LACROSSE_CROSSE_BANDS: Readonly<Partial<Record<AutoMovieArchetypeLacrosseCrosse.Dimension, IAutoMovieModelBand>>> = {
  length: AutoMovieArchetypeDraw.band("m", 0.9, 1.1, LACROSSE_CROSSE_SOURCE),
};
