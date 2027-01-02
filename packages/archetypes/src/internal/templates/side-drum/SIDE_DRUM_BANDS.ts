import type { AutoMovieArchetypeSideDrum } from "../../../templates/music/AutoMovieArchetypeSideDrum";
import type { IAutoMovieModelValue } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { SIDE_DRUM_SONOR_SOURCE } from "./SIDE_DRUM_SONOR_SOURCE";

export const SIDE_DRUM_BANDS: Readonly<Partial<Record<AutoMovieArchetypeSideDrum.Dimension, IAutoMovieModelValue>>> = {
  diameter: AutoMovieArchetypeDraw.value("m", 14 * AutoMovieArchetypeUnits.INCH, SIDE_DRUM_SONOR_SOURCE),
  depth: AutoMovieArchetypeDraw.value("m", AutoMovieArchetypeUnits.FOOT, SIDE_DRUM_SONOR_SOURCE),
  mass: AutoMovieArchetypeDraw.value("kg", 6, SIDE_DRUM_SONOR_SOURCE),
};
