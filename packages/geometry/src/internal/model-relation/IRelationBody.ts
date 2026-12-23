import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";

/** One solid of a named thing, or the corners of a site, in the model at rest. */
export interface IRelationBody {
  /** Where the pose lists what carries it. */
  readonly carrier:
    | { readonly type: "part"; readonly index: number; readonly rest: IAutoMovieModelPart }
    | { readonly type: "site"; readonly index: number; readonly rest: IAutoMovieAffordance };
  /** The joints that move it, from the model's root. */
  readonly joints: readonly string[];
  /** Points whose convex hull, grown by the radius, is the solid. */
  readonly points: readonly IAutoMovieVector3[];
  readonly radius: number;
  /** The same as shapes, one for each point of a site. */
  readonly shapes: readonly IAutoMoviePhysicalShape[];
}
