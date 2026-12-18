import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../models/garment/AutoMovieArchetypeSkirt";

/** One quarter of an `ISkirtDraft`. */
export interface ISkirtQuarter extends Omit<Skirt.IQuarter, "waist" | "hip"> {
  readonly waist: IAutoMovieGarmentDeclaration.Formula;
  readonly hip: IAutoMovieGarmentDeclaration.Formula;
}
