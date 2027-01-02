import type { AutoMovieArchetypeFootballFlag } from "../../../templates/sport/equipment/AutoMovieArchetypeFootballFlag";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { FOOTBALL_FLAG_SOURCE } from "./FOOTBALL_FLAG_SOURCE";

export const FOOTBALL_FLAG_BANDS: Readonly<Record<AutoMovieArchetypeFootballFlag.Size, import("@automovie/interface").IAutoMovieModelBand>> = {
  length: AutoMovieArchetypeDraw.band("m", 0.381, 0.4064, FOOTBALL_FLAG_SOURCE),
  width: AutoMovieArchetypeDraw.band("m", 0.04572, 0.0508, FOOTBALL_FLAG_SOURCE),
  thickness: AutoMovieArchetypeDraw.band("m", 0.000508, 0.00254, FOOTBALL_FLAG_SOURCE),
};
