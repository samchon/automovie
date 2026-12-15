import type {
  AutoMovieHumanSex,
  IAutoMovieGeometryError,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanHeadPlacement,
  IAutoMovieHumanNeckSource,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanHeadPoseCreate } from "../../../internal/head/head-pose/humanHeadPoseCreate";

/**
 * Shared anatomical placement and original neck controls, before either
 * adjoining part is constructed.
 */
export namespace AutoMovieHumanHeadPose {
  /**
   * Prepare shared head placement and neck controls from the registered neck source.
   */
  export function create(
    inputs: IAutoMovieHumanHeadInputs,
    sex: AutoMovieHumanSex,
    source: IAutoMovieHumanNeckSource.IOutput,
  ): IAutoMovieResult<IAutoMovieHumanHeadPlacement.IOutput, IAutoMovieGeometryError, null> {
    return humanHeadPoseCreate(inputs, sex, source);
  }
}
