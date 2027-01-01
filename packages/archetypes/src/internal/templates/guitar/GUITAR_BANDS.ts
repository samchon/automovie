import type { AutoMovieArchetypeGuitar } from "../../../templates/music/AutoMovieArchetypeGuitar";
import type { IAutoMovieModelValue } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { GUITAR_D28_SOURCE } from "./GUITAR_D28_SOURCE";

export const GUITAR_BANDS: Readonly<Partial<Record<AutoMovieArchetypeGuitar.Dimension, IAutoMovieModelValue>>> = {
  scale: AutoMovieArchetypeDraw.value("m", 25.4 * AutoMovieArchetypeUnits.INCH, GUITAR_D28_SOURCE),
  nut: AutoMovieArchetypeDraw.value("m", 1.75 * AutoMovieArchetypeUnits.INCH, GUITAR_D28_SOURCE),
  saddle: AutoMovieArchetypeDraw.value("m", (2 + 5 / 32) * AutoMovieArchetypeUnits.INCH, GUITAR_D28_SOURCE),
};
