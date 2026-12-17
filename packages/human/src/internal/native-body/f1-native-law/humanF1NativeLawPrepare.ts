import type { IAutoMovieViewPart } from "@automovie/interface";

import { humanF1NativeCalibrationReadReference } from "../../calibration/f1-native-calibration/humanF1NativeCalibrationReadReference";
import type { IHumanEyeConstructionParams } from "../../head/eye-construction/IHumanEyeConstructionParams";
import type { IHumanBreastProjectionParams } from "../../trunk-connections/breast-projection/IHumanBreastProjectionParams";
import type { IHumanBreastProjectionPrepared } from "../../trunk-connections/breast-projection/IHumanBreastProjectionPrepared";
import { prepareHumanBreastProjection } from "../../trunk-connections/breast-projection/prepareHumanBreastProjection";
import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";
import type { IAutoMovieHumanF1NativeLaw } from "../f1-contracts/IAutoMovieHumanF1NativeLaw";
import type { IAutoMovieHumanF1NativeRoot } from "../f1-contracts/IAutoMovieHumanF1NativeRoot";
import type { HumanF1NativeBuildResult } from "../f1-native-build/HumanF1NativeBuildResult";
import { buildHumanF1Native } from "../f1-native-build/buildHumanF1Native";
import type { AutoMovieHumanF1NativeCalibration } from "../f1/AutoMovieHumanF1NativeCalibration";
import { HUMAN_F1_BREAST_PROJECTION_PARAMS } from "../f1/HUMAN_F1_BREAST_PROJECTION_PARAMS";
import { HUMAN_F1_CONSTRUCTION_PARAMS } from "../f1/HUMAN_F1_CONSTRUCTION_PARAMS";
import { HUMAN_F1_NATIVE_BUILD_PARAMS } from "../f1/HUMAN_F1_NATIVE_BUILD_PARAMS";
import { HUMAN_F1_NOSTRIL_ADVANCE_PARAMS } from "../f1/HUMAN_F1_NOSTRIL_ADVANCE_PARAMS";
import type { IHumanNativeBuildParams } from "../native-scaling/IHumanNativeBuildParams";
import type { IHumanNostrilAdvanceParams } from "../nostril-advance/IHumanNostrilAdvanceParams";

/**
 * Resolve the actual F1 calibration once for this original assembly/source-bank lifetime.
 */
export function humanF1NativeLawPrepare(
  original: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
  eyeParams: IHumanEyeConstructionParams = HUMAN_F1_CONSTRUCTION_PARAMS.head.eye,
  nostrilAdvance: IHumanNostrilAdvanceParams = HUMAN_F1_NOSTRIL_ADVANCE_PARAMS,
  projectionParams: IHumanBreastProjectionParams = HUMAN_F1_BREAST_PROJECTION_PARAMS,
  preset: IHumanNativeBuildParams = HUMAN_F1_NATIVE_BUILD_PARAMS,
): IAutoMovieHumanF1NativeLaw.IPrepared {
  const began: number = performance.now();
  let nativeSourceReadAttempts: number = 0;
  const {
    fields,
    projectionOwner,
  }: AutoMovieHumanF1NativeCalibration.IReference =
    humanF1NativeCalibrationReadReference(
      original,
      originals,
      (): void => {
        nativeSourceReadAttempts++;
      },
      preset,
    );
  const breastProjection: IHumanBreastProjectionPrepared =
    prepareHumanBreastProjection(original, originals, projectionParams);
  const rootCalibrations: Map<
    string,
    IAutoMovieHumanF1NativeRoot.ICalibration
  > = new Map();
  return {
    fields,
    calibration: {
      nativeSourceReadAttempts,
      originalProjection: projectionOwner.calibration,
      milliseconds: performance.now() - began,
    },
    apply: (
      next: IAutoMovieHumanF1NativeLaw.IFields,
      bone: IAutoMovieHumanF1.IAssembly,
    ): IAutoMovieHumanF1.IAssembly => {
      const result: HumanF1NativeBuildResult =
        buildHumanF1Native(
          { scope: "all", fields: next },
          original,
          bone,
          originals,
          fields,
          rootCalibrations,
          projectionOwner,
          breastProjection,
          eyeParams,
          nostrilAdvance,
          projectionParams,
          preset,
        );
      if (result.scope !== "all")
        throw new Error("complete native builder returned another scope");
      return result.assembly;
    },
    tapeFamilies: (
      next: IAutoMovieHumanF1NativeLaw.ITapeFields,
    ): IAutoMovieHumanF1NativeLaw.ITapeFamilies => {
      const result: HumanF1NativeBuildResult =
        buildHumanF1Native(
          { scope: "tapes", fields: next },
          original,
          original,
          originals,
          fields,
          rootCalibrations,
          projectionOwner,
          breastProjection,
          eyeParams,
          nostrilAdvance,
          projectionParams,
          preset,
        );
      if (result.scope !== "tapes")
        throw new Error("tape native builder returned another scope");
      return { trunk: result.trunk, breast: result.breast };
    },
  };
}
