import type { AutoMovieArchetypeGolfClub } from "../../../templates/sport/equipment/AutoMovieArchetypeGolfClub";
import type { IAutoMovieModelBand } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { GOLF_CLUB_DRIVER_SOURCE } from "./GOLF_CLUB_DRIVER_SOURCE";
import { GOLF_CLUB_PUTTER_SOURCE } from "./GOLF_CLUB_PUTTER_SOURCE";

export const GOLF_CLUB_BANDS: Readonly<Record<AutoMovieArchetypeGolfClub.Kind, Readonly<Partial<Record<AutoMovieArchetypeGolfClub.Dimension, IAutoMovieModelBand>>>>> = {
  driver: { length: AutoMovieArchetypeDraw.band("m", 45.5 * AutoMovieArchetypeUnits.INCH, 46 * AutoMovieArchetypeUnits.INCH, GOLF_CLUB_DRIVER_SOURCE) },
  iron: {},
  putter: { length: AutoMovieArchetypeDraw.band("m", 33 * AutoMovieArchetypeUnits.INCH, 35 * AutoMovieArchetypeUnits.INCH, GOLF_CLUB_PUTTER_SOURCE) },
};
