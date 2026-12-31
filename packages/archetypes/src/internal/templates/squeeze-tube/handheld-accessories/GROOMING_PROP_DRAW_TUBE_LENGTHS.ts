import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { noted } from "../authored-measures/noted";
import { GROOMING_ALLTUB_SOURCE } from "./GROOMING_ALLTUB_SOURCE";
import type { GroomingPropDrawModel } from "./GroomingPropDrawModel";

/** Metre-valued length bands indexed by the selected Alltub diameter model. */
export const GROOMING_PROP_DRAW_TUBE_LENGTHS: Readonly<
  Partial<Record<GroomingPropDrawModel, IAutoMovieModelBand>>
> = {
  alltub13_5: AutoMovieArchetypeDraw.band("m", 
    0.045,
    0.16,
    noted(GROOMING_ALLTUB_SOURCE, "the 13.5 mm tube's lengths"),
  ),
  alltub19: AutoMovieArchetypeDraw.band("m", 
    0.045,
    0.16,
    noted(GROOMING_ALLTUB_SOURCE, "the 19 mm tube's lengths"),
  ),
  alltub22: AutoMovieArchetypeDraw.band("m", 
    0.075,
    0.125,
    noted(GROOMING_ALLTUB_SOURCE, "the 22 mm tube's lengths"),
  ),
  alltub25: AutoMovieArchetypeDraw.band("m", 
    0.075,
    0.16,
    noted(GROOMING_ALLTUB_SOURCE, "the 25 mm tube's lengths"),
  ),
  alltub28: AutoMovieArchetypeDraw.band("m", 
    0.075,
    0.19,
    noted(GROOMING_ALLTUB_SOURCE, "the 28 mm tube's lengths"),
  ),
  alltub30: AutoMovieArchetypeDraw.band("m", 
    0.075,
    0.19,
    noted(GROOMING_ALLTUB_SOURCE, "the 30 mm tube's lengths"),
  ),
  alltub35: AutoMovieArchetypeDraw.band("m", 
    0.075,
    0.181,
    noted(GROOMING_ALLTUB_SOURCE, "the 35 mm tube's lengths"),
  ),
  alltub38: AutoMovieArchetypeDraw.band("m", 
    0.075,
    0.205,
    noted(GROOMING_ALLTUB_SOURCE, "the 38 mm tube's lengths"),
  ),
  alltub40: AutoMovieArchetypeDraw.band("m", 
    0.06,
    0.2,
    noted(GROOMING_ALLTUB_SOURCE, "the 40 mm tube's lengths"),
  ),
  alltub50: AutoMovieArchetypeDraw.band("m", 
    0.06,
    0.2,
    noted(GROOMING_ALLTUB_SOURCE, "the 50 mm tube's lengths"),
  ),
};
