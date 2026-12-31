import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { CARE_ITEM_LIPSTICK_SOURCE } from "./CARE_ITEM_LIPSTICK_SOURCE";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";
import type { GroomingPropDrawKind } from "./GroomingPropDrawKind";

/**
 * Applicable free measurements by kind. A selected tube model supplies the
 * length band.
 */
export const GROOMING_PROP_DRAW_BANDS: Readonly<
  Record<GroomingPropDrawKind, Readonly<Partial<Record<GroomingPropDrawDimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
> = {
  tissue: {},
  comb: {},
  toothbrush: {},
  tube: {},
  razor: {},
  lipstick: {
    caseLength: AutoMovieArchetypeDraw.value(
      "m",
      0.074,
      CARE_ITEM_LIPSTICK_SOURCE,
    ),
    width: AutoMovieArchetypeDraw.value("m", 0.021, CARE_ITEM_LIPSTICK_SOURCE),
  },
};
