import type {
  IAutoMovieHumanNativeProjectionPath,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanEyeConstructionParams } from "../../head/eye-construction/IHumanEyeConstructionParams";
import type { IHumanBreastProjectionParams } from "../../trunk-connections/breast-projection/IHumanBreastProjectionParams";
import type { IHumanBreastProjectionPrepared } from "../../trunk-connections/breast-projection/IHumanBreastProjectionPrepared";
import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";
import type { IAutoMovieHumanF1NativeLaw } from "../f1-contracts/IAutoMovieHumanF1NativeLaw";
import type { IAutoMovieHumanF1NativeRoot } from "../f1-contracts/IAutoMovieHumanF1NativeRoot";
import type { HumanF1NativeBuildRequest } from "../f1-native-build/HumanF1NativeBuildRequest";
import type { HumanF1NativeBuildResult } from "../f1-native-build/HumanF1NativeBuildResult";
import { buildHumanF1Native } from "../f1-native-build/buildHumanF1Native";
import type { IHumanNativeBuildParams } from "../native-scaling/IHumanNativeBuildParams";
import type { IHumanNostrilAdvanceParams } from "../nostril-advance/IHumanNostrilAdvanceParams";
import { HUMAN_F1_BREAST_PROJECTION_PARAMS } from "./HUMAN_F1_BREAST_PROJECTION_PARAMS";
import { HUMAN_F1_CONSTRUCTION_PARAMS } from "./HUMAN_F1_CONSTRUCTION_PARAMS";
import { HUMAN_F1_NATIVE_BUILD_PARAMS } from "./HUMAN_F1_NATIVE_BUILD_PARAMS";
import { HUMAN_F1_NOSTRIL_ADVANCE_PARAMS } from "./HUMAN_F1_NOSTRIL_ADVANCE_PARAMS";

/**
 * Qualified native field/source construction delegating to the single internal
 * builder with injectable eye, nostril and projection parameters (defaulting to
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
    breastProjection: IHumanBreastProjectionPrepared,
    eyeParams: IHumanEyeConstructionParams = HUMAN_F1_CONSTRUCTION_PARAMS.head.eye,
    nostrilAdvance: IHumanNostrilAdvanceParams = HUMAN_F1_NOSTRIL_ADVANCE_PARAMS,
    projectionParams: IHumanBreastProjectionParams = HUMAN_F1_BREAST_PROJECTION_PARAMS,
    preset: IHumanNativeBuildParams = HUMAN_F1_NATIVE_BUILD_PARAMS,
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
      projectionParams,
      preset,
    );
  }
}
