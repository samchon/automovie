import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieRigChannel,
  IAutoMovieRigCoupling,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieTolerance,
} from "@automovie/interface";

import { measurePartSceneTolerance } from "../internal/part-model/measurePartSceneTolerance";
import type { IAutoMovieGeometryPartCompiled } from "./IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartSpaceCompiled } from "./IAutoMovieGeometryPartSpaceCompiled";

/**
 * Spatial and angular tolerance derivation over compiled part-models, rigs, and spaces.
 */
export namespace AutoMovieGeometryPartTolerance {
  /** Inputs supplying local geometry and mechanism scales for one part scene. */
  export interface ISpatialToleranceInput {
    readonly partModels: Iterable<IAutoMovieGeometryPartCompiled | null>;
    readonly rigs: readonly {
      readonly links:
        | readonly IAutoMovieRigLink[]
        | IAutoMovieCompilerQueryContext.IData<readonly IAutoMovieRigLink[]>
        | undefined;
      readonly joints:
        | readonly IAutoMovieRigJoint[]
        | IAutoMovieCompilerQueryContext.IData<readonly IAutoMovieRigJoint[]>
        | undefined;
      readonly channels?:
        | readonly IAutoMovieRigChannel[]
        | IAutoMovieCompilerQueryContext.IData<readonly IAutoMovieRigChannel[]>
        | undefined;
      readonly couplings?:
        | readonly IAutoMovieRigCoupling[]
        | IAutoMovieCompilerQueryContext.IData<readonly IAutoMovieRigCoupling[]>
        | undefined;
    }[];
    readonly space: Pick<IAutoMovieGeometryPartSpaceCompiled, "occurrences" | "openings" | "ways">;
  }

  /** Spatial distance and angular tolerance bounds without timing policy. */
  export type ISpatialTolerance = Pick<IAutoMovieTolerance, "distance" | "angle">;

  /**
   * Measure local spatial and angular tolerance bounds across compiled part-models, rigs,
   * and fallback space geometry under `AutoMovieGeometryTolerance.POLICY`.
   *
   * Returns `null` when no positive local extent exists.
   */
  export function measureSpatialTolerance(
    props: ISpatialToleranceInput,
  ): ISpatialTolerance | null {
    return measurePartSceneTolerance(props);
  }
}
