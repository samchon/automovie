import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { noted } from "../authored-measures/noted";
import { GROOMING_ALLTUB_SOURCE } from "./GROOMING_ALLTUB_SOURCE";
import type { GroomingPropDrawModel } from "./GroomingPropDrawModel";

/** Metre-valued length bands indexed by the selected Alltub diameter model. */
export const GROOMING_PROP_DRAW_TUBE_LENGTHS: Readonly<
  Partial<Record<GroomingPropDrawModel, IAutoMovieModelBand>>
> = {
  alltub13_5: AutoMovieArchetypeBand.metres(
    0.045,
    0.16,
    noted(GROOMING_ALLTUB_SOURCE, "the 13.5 mm tube's lengths"),
  ),
  alltub19: AutoMovieArchetypeBand.metres(
    0.045,
    0.16,
    noted(GROOMING_ALLTUB_SOURCE, "the 19 mm tube's lengths"),
  ),
  alltub22: AutoMovieArchetypeBand.metres(
    0.075,
    0.125,
    noted(GROOMING_ALLTUB_SOURCE, "the 22 mm tube's lengths"),
  ),
  alltub25: AutoMovieArchetypeBand.metres(
    0.075,
    0.16,
    noted(GROOMING_ALLTUB_SOURCE, "the 25 mm tube's lengths"),
  ),
  alltub28: AutoMovieArchetypeBand.metres(
    0.075,
    0.19,
    noted(GROOMING_ALLTUB_SOURCE, "the 28 mm tube's lengths"),
  ),
  alltub30: AutoMovieArchetypeBand.metres(
    0.075,
    0.19,
    noted(GROOMING_ALLTUB_SOURCE, "the 30 mm tube's lengths"),
  ),
  alltub35: AutoMovieArchetypeBand.metres(
    0.075,
    0.181,
    noted(GROOMING_ALLTUB_SOURCE, "the 35 mm tube's lengths"),
  ),
  alltub38: AutoMovieArchetypeBand.metres(
    0.075,
    0.205,
    noted(GROOMING_ALLTUB_SOURCE, "the 38 mm tube's lengths"),
  ),
  alltub40: AutoMovieArchetypeBand.metres(
    0.06,
    0.2,
    noted(GROOMING_ALLTUB_SOURCE, "the 40 mm tube's lengths"),
  ),
  alltub50: AutoMovieArchetypeBand.metres(
    0.06,
    0.2,
    noted(GROOMING_ALLTUB_SOURCE, "the 50 mm tube's lengths"),
  ),
};
