import type {
  IAutoMovieModelProducts,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

/** Collision queries need carrier topology, with no drive or mass fields. */
export interface IBodyGeometry extends Pick<
  IAutoMovieModelProducts.IHumanSegments,
  "joints" | "collisionExclusions"
> {
  readonly segments: readonly {
    readonly bone: string;
    readonly shapes: readonly IAutoMoviePhysicalShape[];
  }[];
}
