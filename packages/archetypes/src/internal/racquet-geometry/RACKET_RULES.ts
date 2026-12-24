import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { RACKET_BWF_SOURCE } from "./RACKET_BWF_SOURCE";
import { RACKET_FIP_SOURCE } from "./RACKET_FIP_SOURCE";
import { RACKET_ITF_SOURCE } from "./RACKET_ITF_SOURCE";

type Dimension = AutoMovieArchetypeRacket.Dimension;
type Row = Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>;

const most = (
  maximum: number,
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  required: true,
  minimum: 0,
  maximum,
  open: "minimum",
  unit: "m",
  source,
});

/** The greatest sizes each sport's rules allow a racket. */
export const RACKET_RULES: Readonly<Record<AutoMovieArchetypeRacket.Kind, Row>> =
  {
    tennis: {
      length: most(0.737, `${RACKET_ITF_SOURCE}: at most 73.7 cm long`),
    },
    badminton: {
      length: most(0.68, `${RACKET_BWF_SOURCE}: at most 680 mm long`),
      headWidth: most(
        0.23,
        `${RACKET_BWF_SOURCE}: the frame at most 230 mm wide`,
      ),
      headLength: most(
        0.28,
        `${RACKET_BWF_SOURCE}: the strung area at most 280 mm long, which the model's whole head keeps`,
      ),
    },
    squash: {},
    tableTennis: {},
    padel: {
      length: most(0.455, `${RACKET_FIP_SOURCE}: at most 455 mm long`),
      headWidth: most(0.26, RACKET_FIP_SOURCE),
      handleLength: most(0.2, RACKET_FIP_SOURCE),
      thickness: most(0.038, RACKET_FIP_SOURCE),
    },
  };
