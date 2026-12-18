import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";

/**
 * A skirt's draft as `declareSkirt` reads it: the arcs and the hip's drop may be
 * formulas that the compiler evaluates, so that a caller states how they follow
 * from its measures.
 */
export interface ISkirtDraft
  extends Omit<
    Skirt.IDraft,
    "frontLeft" | "frontRight" | "backLeft" | "backRight" | "hipDrop"
  > {
  readonly frontLeft: ISkirtQuarter;
  readonly frontRight: ISkirtQuarter;
  readonly backLeft: ISkirtQuarter;
  readonly backRight: ISkirtQuarter;
  readonly hipDrop: IAutoMovieGarmentDeclaration.Formula;
}

/** One quarter of an `ISkirtDraft`. */
export interface ISkirtQuarter extends Omit<Skirt.IQuarter, "waist" | "hip"> {
  readonly waist: IAutoMovieGarmentDeclaration.Formula;
  readonly hip: IAutoMovieGarmentDeclaration.Formula;
}
