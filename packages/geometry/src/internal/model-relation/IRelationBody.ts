import type {
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISeparationCore } from "../shape-separation/ISeparationCore";

/** One solid of a named thing, or its flat face or a site's, in the model at rest. */
export interface IRelationBody {
  /** Where the pose lists what carries it. */
  readonly carrier:
    | { readonly type: "part"; readonly index: number; readonly rest: IAutoMovieModelPart }
    | { readonly type: "site"; readonly index: number; readonly rest: IAutoMovieModelPlace };
  /** The joints that move it, from the model's root. */
  readonly joints: readonly string[];
  /** Points whose convex hull, grown by the radius, is the solid. */
  readonly points: readonly IAutoMovieVector3[];
  readonly radius: number;
  /** Prepare the same for separation from others. */
  readonly core: () => ISeparationCore;
}
