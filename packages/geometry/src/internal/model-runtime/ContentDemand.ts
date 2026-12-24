import type { IAutoMovieCompilerModel } from "@automovie/interface";

/** The products that are computed from the content of a model. The others are its tables. */
export type ContentDemand = Extract<IAutoMovieCompilerModel.IProduct[1], {
  readonly type: "drivenParts" | "jointMoment" | "jointResistance" | "moment" | "restExtent" | "restLinks" | "runningGear";
}>;
