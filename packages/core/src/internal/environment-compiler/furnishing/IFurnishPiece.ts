import type {
  IAutoMovieEnvironmentPiece,
  IAutoMovieModel,
  IAutoMoviePropBox,
} from "@automovie/interface";

import type { IFurnishBox } from "./IFurnishBox";
import type { IFurnishSite } from "./IFurnishSite";

/** A stated piece whose model is read and whose references hold. */
export interface IFurnishPiece {
  /** What the author states. */
  readonly stated: IAutoMovieEnvironmentPiece;

  /** Where the content states it, such as `pieces.sofa`. */
  readonly path: string;

  /** Its model at rest. */
  readonly model: IAutoMovieModel;

  /** The box about the model at rest, in its own space. */
  readonly bounds: IAutoMoviePropBox;

  /** That box on the floor. */
  readonly box: IFurnishBox;

  /** The face of the other piece that it lies on, when its relation is `on`. */
  readonly site: IFurnishSite | null;
}
