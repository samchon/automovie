import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeBoard } from "../../models/architecture/structure/AutoMovieArchetypeBoard";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { BOARD_DIMENSIONS_CLARIDGE } from "./BOARD_DIMENSIONS_CLARIDGE";
import { BOARD_DIMENSIONS_GHENT_059 } from "./BOARD_DIMENSIONS_GHENT_059";
import { BOARD_DIMENSIONS_GHENT_M1 } from "./BOARD_DIMENSIONS_GHENT_M1";
import { BOARD_DIMENSIONS_LETHBRIDGE } from "./BOARD_DIMENSIONS_LETHBRIDGE";

/** The cited band of each free dimension, by kind. */
export const BOARD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBoard.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBoard.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  whiteboard: {
    depth: AutoMovieArchetypeBand.metres(
      (5 / 8) * AutoMovieArchetypeUnits.INCH,
      (5 / 8) * AutoMovieArchetypeUnits.INCH,
      BOARD_DIMENSIONS_GHENT_M1,
    ),
    tray: AutoMovieArchetypeBand.metres(
      (3 + 1 / 8) * AutoMovieArchetypeUnits.INCH,
      (3 + 1 / 8) * AutoMovieArchetypeUnits.INCH,
      BOARD_DIMENSIONS_GHENT_M1,
    ),
    mount: AutoMovieArchetypeBand.metres(
      915 * AutoMovieArchetypeUnits.MILLIMETRE,
      915 * AutoMovieArchetypeUnits.MILLIMETRE,
      BOARD_DIMENSIONS_LETHBRIDGE,
    ),
  },
  blackboard: {
    depth: AutoMovieArchetypeBand.metres(
      0.5 * AutoMovieArchetypeUnits.INCH,
      0.5 * AutoMovieArchetypeUnits.INCH,
      BOARD_DIMENSIONS_CLARIDGE,
    ),
    tray: AutoMovieArchetypeBand.metres(
      1 * AutoMovieArchetypeUnits.INCH,
      1 * AutoMovieArchetypeUnits.INCH,
      BOARD_DIMENSIONS_CLARIDGE,
    ),
  },
  noticeBoard: {
    depth: AutoMovieArchetypeBand.metres(
      (11 / 16) * AutoMovieArchetypeUnits.INCH,
      (11 / 16) * AutoMovieArchetypeUnits.INCH,
      BOARD_DIMENSIONS_GHENT_059,
    ),
  },
};
