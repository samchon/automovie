import type {
  IAutoMovieCompiledModel, IAutoMovieGeometry, IAutoMovieMotionBranch, IAutoMoviePhysicalShape,
  IAutoMovieQuaternion, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import type { IGrowthTwigs } from "../model-vegetation/IGrowthTwigs";
import type { ISpatialPathTable } from "../spatial-path/ISpatialPathTable";

/** One form in element space, before any occurrence is named or placed. */
export interface IModelForm {
  readonly twigs?: IGrowthTwigs;
  readonly stem?: IAutoMovieMotionBranch;
  readonly track?: ISpatialPathTable;
  readonly geometry: IAutoMovieGeometry;
  readonly frame: IAutoMovieTransform;
  readonly cell?: IAutoMovieCompiledModel.ICell;
  readonly solid?: IAutoMoviePhysicalShape;
  readonly loose?: boolean;
  readonly volume: number;
  readonly centroid: IAutoMovieVector3;
  readonly unit: IAutoMovieVector3;
  readonly inertiaRotation: IAutoMovieQuaternion;
}
