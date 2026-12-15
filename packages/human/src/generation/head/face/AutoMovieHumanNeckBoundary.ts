import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanHeadNeckCurves,
  IAutoMovieHumanNeckBoundary,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanNeckBoundaryCreate } from "../../../internal/body-surface/neck-boundary/humanNeckBoundaryCreate";

/** Original regular neck boundary from shared scalar/section/frame laws, before either part or any raw chain. */
export namespace AutoMovieHumanNeckBoundary {
  /**
   * Admit the native section and prepare its neck seat at a physical Y station in millimetres.
   */
  export function create(
    controls: IAutoMovieHumanHeadNeckCurves.IOutput,
    station: number,
  ): IAutoMovieResult<IAutoMovieHumanNeckBoundary.IOutput, IAutoMovieGeometryError, null> {
    return humanNeckBoundaryCreate(controls, station);
  }
}
