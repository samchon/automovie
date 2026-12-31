import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { noted } from "../authored-measures/noted";

/**
 * The boxing rules, read.
 */
const BOXING_GLOVE_IBA_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "IBA Technical and Competition Rules, 15 April 2026",
  address: "https://www.iba.sport/wp-content/uploads/2026/06/20260415-IBA-Technical-Competition-Rules.pdf",
};

/** The band of each boxing glove dimension except the measured width and catalogue mass. */
export const BOXING_GLOVE_BANDS: Readonly<
  Record<"length" | "height" | "cuff", IAutoMovieModelBand | IAutoMovieModelValue>
> = {
  length: AutoMovieArchetypeDraw.value(
    "m",
    0.2,
    noted(BOXING_GLOVE_IBA_SOURCE, "Appendix 11: the glove 20 cm long"),
  ),
  height: AutoMovieArchetypeDraw.band("m", 
    0.14,
    0.16,
    noted(BOXING_GLOVE_IBA_SOURCE, "Appendix 11: 14 to 16 cm"),
  ),
  cuff: AutoMovieArchetypeDraw.band("m", 
    0.08,
    0.1,
    noted(BOXING_GLOVE_IBA_SOURCE, "Appendix 11: the cuff 8 to 10 cm"),
  ),
};
