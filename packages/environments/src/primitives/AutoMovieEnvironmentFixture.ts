import type {
  IAutoMovieCompilerReference,
  IAutoMovieEnvironmentPiece,
  IAutoMoviePart,
  IAutoMoviePartPlacement,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareFixture } from "../internal/primitives/declareFixture";
import { declarePlacementSet } from "../internal/primitives/declarePlacementSet";

export namespace AutoMovieEnvironmentFixture {
  /** A filling keeps the port, site and control map of a supplied use. */
  export type Source = IAutoMoviePart | IAutoMoviePartUse | IAutoMovieCompilerReference<"part-model">;

  export interface IProps extends Omit<IAutoMovieEnvironmentPiece, "model"> {
    readonly model: Source;
  }

  type Supplied<P> = P extends unknown ? Omit<P, "use"> & { readonly part: Source } : never;

  export interface IPlacementSet {
    /** Keyed groups keep their copies on the supplied use. */
    readonly pieces: readonly Supplied<IAutoMoviePartPlacement>[];
  }

  /** Bind supplied parts to named placements without expanding copies. */
  export function placementSet(props: IPlacementSet): readonly IAutoMoviePartPlacement[] {
    return declarePlacementSet(props);
  }

  /** Place a supplied part by its relation and publish it as a prop. */
  export function piece(props: IProps): IAutoMovieEnvironmentPiece {
    return declareFixture(props);
  }
}
