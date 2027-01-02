import type { AutoMovieArchetypeShuttlecock } from "../../../templates/sport/AutoMovieArchetypeShuttlecock";
import type { IAutoMovieModelBand } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { SHUTTLECOCK_BWF_SOURCE } from "./SHUTTLECOCK_BWF_SOURCE";

export const SHUTTLECOCK_BANDS: Readonly<Partial<Record<AutoMovieArchetypeShuttlecock.Dimension, IAutoMovieModelBand>>> = {
  corkDiameter: AutoMovieArchetypeDraw.band("m", 0.025, 0.028, SHUTTLECOCK_BWF_SOURCE),
  featherLength: AutoMovieArchetypeDraw.band("m", 0.062, 0.07, SHUTTLECOCK_BWF_SOURCE),
  skirtDiameter: AutoMovieArchetypeDraw.band("m", 0.058, 0.068, SHUTTLECOCK_BWF_SOURCE),
  mass: AutoMovieArchetypeDraw.band("kg", 0.00474, 0.0055, SHUTTLECOCK_BWF_SOURCE),
};
