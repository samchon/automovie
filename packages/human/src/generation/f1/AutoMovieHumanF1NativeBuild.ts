import type {
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanF1NativeRoot,
  IAutoMovieHumanNativeProjectionPath,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_F1_EYE_PARAMS } from "../../internal/head/HUMAN_F1_EYE_PARAMS";
import type { IHumanEyeConstructionParams } from "../../internal/head/eye-construction/IHumanEyeConstructionParams";
import type { HumanF1NativeBuildRequest } from "../../internal/native-body/f1-native-build/HumanF1NativeBuildRequest";
import type { HumanF1NativeBuildResult } from "../../internal/native-body/f1-native-build/HumanF1NativeBuildResult";
import { buildHumanF1Native } from "../../internal/native-body/f1-native-build/buildHumanF1Native";
import { HUMAN_F1_NOSTRIL_ADVANCE_PARAMS } from "../../internal/native-body/f1/HUMAN_F1_NOSTRIL_ADVANCE_PARAMS";
import type { IHumanNostrilAdvanceParams } from "../../internal/native-body/nostril-advance/IHumanNostrilAdvanceParams";
import type { AutoMovieHumanF1BreastProjection } from "../AutoMovieHumanF1BreastProjection";

/**
 * Qualified native field/source construction delegating to the single internal
 * builder with injectable eye and nostril-advance parameters (defaulting to
 * the F1 specimen parameter presets).
 */
export namespace AutoMovieHumanF1NativeBuild {
  /**
   * The actual complete-source or two-family tape request, never a padded
   * partial figure.
   */
  export type Request = HumanF1NativeBuildRequest;

  /**
   * Complete assembly or the two exact tape-family definitions from that same
   * builder.
   */
  export type Result = HumanF1NativeBuildResult;

  /**
   * Build the shared original source definitions and dependent complete
   * assembly without lofting.
   */
  export function create(
    request: Request,
    original: IAutoMovieHumanF1.IAssembly,
    bone: IAutoMovieHumanF1.IAssembly,
    originals: ReadonlyMap<string, IAutoMovieViewPart>,
    zero: IAutoMovieHumanF1NativeLaw.IFields,
    rootCalibrations: Map<string, IAutoMovieHumanF1NativeRoot.ICalibration>,
    projectionOwner: IAutoMovieHumanNativeProjectionPath.IProjectionOwner,
    breastProjection: AutoMovieHumanF1BreastProjection.IPrepared,
    eyeParams: IHumanEyeConstructionParams = HUMAN_F1_EYE_PARAMS,
    nostrilAdvance: IHumanNostrilAdvanceParams = HUMAN_F1_NOSTRIL_ADVANCE_PARAMS,
  ): Result {
    return buildHumanF1Native(
      request,
      original,
      bone,
      originals,
      zero,
      rootCalibrations,
      projectionOwner,
      breastProjection,
      eyeParams,
      nostrilAdvance,
    );
  }
}
