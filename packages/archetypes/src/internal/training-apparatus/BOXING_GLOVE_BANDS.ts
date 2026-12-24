import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/**
 * The boxing rules, read.
 */
const BOXING_GLOVE_IBA_SOURCE: string = "IBA Technical and Competition Rules, 15 April 2026 (https://www.iba.sport/wp-content/uploads/2026/06/20260415-IBA-Technical-Competition-Rules.pdf)";

/** The band of each boxing glove dimension except the measured width and catalogue mass. */
export const BOXING_GLOVE_BANDS: Readonly<
  Record<"length" | "height" | "cuff", IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.2,
    0.2,
    `${BOXING_GLOVE_IBA_SOURCE}, Appendix 11: the glove 20 cm long`,
  ),
  height: AutoMovieArchetypeBand.metres(
    0.14,
    0.16,
    `${BOXING_GLOVE_IBA_SOURCE}, Appendix 11: 14 to 16 cm`,
  ),
  cuff: AutoMovieArchetypeBand.metres(
    0.08,
    0.1,
    `${BOXING_GLOVE_IBA_SOURCE}, Appendix 11: the cuff 8 to 10 cm`,
  ),
};
