import { AutoMovieArchetypeBand } from "../../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";

import { PAD } from "./PAD";

/*
 * A helmet's padding.
 */
const pad: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.metres(
  0.75 * AutoMovieArchetypeUnits.INCH,
  0.75 * AutoMovieArchetypeUnits.INCH,
  PAD,
  true,
);

export { pad as armourDataPad };
