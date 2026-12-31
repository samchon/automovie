import type { AutoMovieArchetypeWheelchair } from "../../../../templates/vehicles/AutoMovieArchetypeWheelchair";
import { modelsWheelchairRecipe } from "./modelsWheelchairRecipe";

/**
 * Each kind's read models whole, from `WHEELCHAIR_SHEET_ROWS`: every figure a
 * row gives for one seat width, converted to metres. The table is generated
 * from the sheet, so its keys are the names `IKindModels` lists.
 */
export const WHEELCHAIR_RECIPE_MODELS: Readonly<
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
  selfPropelled: modelsWheelchairRecipe("selfPropelled", 24),
  transport: modelsWheelchairRecipe("transport", 14),
};
