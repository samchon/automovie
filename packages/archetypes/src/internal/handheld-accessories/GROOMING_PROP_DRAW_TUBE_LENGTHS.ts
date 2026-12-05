import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { GroomingPropDrawData } from "./GroomingPropDrawData";

import type { GroomingPropDrawModel } from "./GroomingPropDrawModel";

/** Metre-valued length bands indexed by the selected Alltub diameter model. */
export const GROOMING_PROP_DRAW_TUBE_LENGTHS: Readonly<
  Partial<Record<GroomingPropDrawModel, IAutoMovieArchetypeBand>>
> = {
  alltub13_5: AutoMovieArchetypeBand.metres(
    0.045,
    0.16,
    `${GroomingPropDrawData.ALLTUB}: the 13.5 mm tube's lengths`,
  ),
  alltub19: AutoMovieArchetypeBand.metres(
    0.045,
    0.16,
    `${GroomingPropDrawData.ALLTUB}: the 19 mm tube's lengths`,
  ),
  alltub22: AutoMovieArchetypeBand.metres(
    0.075,
    0.125,
    `${GroomingPropDrawData.ALLTUB}: the 22 mm tube's lengths`,
  ),
  alltub25: AutoMovieArchetypeBand.metres(
    0.075,
    0.16,
    `${GroomingPropDrawData.ALLTUB}: the 25 mm tube's lengths`,
  ),
  alltub28: AutoMovieArchetypeBand.metres(
    0.075,
    0.19,
    `${GroomingPropDrawData.ALLTUB}: the 28 mm tube's lengths`,
  ),
  alltub30: AutoMovieArchetypeBand.metres(
    0.075,
    0.19,
    `${GroomingPropDrawData.ALLTUB}: the 30 mm tube's lengths`,
  ),
  alltub35: AutoMovieArchetypeBand.metres(
    0.075,
    0.181,
    `${GroomingPropDrawData.ALLTUB}: the 35 mm tube's lengths`,
  ),
  alltub38: AutoMovieArchetypeBand.metres(
    0.075,
    0.205,
    `${GroomingPropDrawData.ALLTUB}: the 38 mm tube's lengths`,
  ),
  alltub40: AutoMovieArchetypeBand.metres(
    0.06,
    0.2,
    `${GroomingPropDrawData.ALLTUB}: the 40 mm tube's lengths`,
  ),
  alltub50: AutoMovieArchetypeBand.metres(
    0.06,
    0.2,
    `${GroomingPropDrawData.ALLTUB}: the 50 mm tube's lengths`,
  ),
};
