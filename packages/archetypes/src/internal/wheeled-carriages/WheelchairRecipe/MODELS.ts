import type { AutoMovieArchetypeWheelchair } from "../../../vehicles/AutoMovieArchetypeWheelchair";

import { wheelchairRecipeModels as models } from "./wheelchairRecipeModels";

/**
 * Each kind's read models whole, from `WHEELCHAIR_SHEET.ROWS`: every figure a
 * row gives for one seat width, converted to metres. The table is generated
 * from the sheet, so its keys are the names `IKindModels` lists.
 */
export const MODELS: Readonly<
  Record<
    AutoMovieArchetypeWheelchair.Kind,
    Readonly<
      Record<
        string,
        Readonly<
          Partial<Record<AutoMovieArchetypeWheelchair.Dimension, number>>
        >
      >
    >
  >
> = {
  selfPropelled: models("selfPropelled", 24),
  transport: models("transport", 14),
};
