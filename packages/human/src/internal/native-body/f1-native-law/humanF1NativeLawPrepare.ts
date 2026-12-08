import type {
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanF1NativeRoot,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { AutoMovieHumanF1BreastProjection } from "../../../generation/AutoMovieHumanF1BreastProjection";
import type { AutoMovieHumanF1NativeCalibration } from "../../../generation/AutoMovieHumanF1NativeCalibration";
import { humanF1NativeCalibrationReadReference } from "../../calibration/f1-native-calibration/humanF1NativeCalibrationReadReference";
import { humanF1BreastProjectionPrepare } from "../../chest/f1-breast-projection/humanF1BreastProjectionPrepare";
import { HUMAN_F1_EYE_PARAMS } from "../../head/HUMAN_F1_EYE_PARAMS";
import type { IHumanEyeConstructionParams } from "../../head/eye-construction/IHumanEyeConstructionParams";
import type { HumanF1NativeBuildResult } from "../f1-native-build/HumanF1NativeBuildResult";
import { buildHumanF1Native } from "../f1-native-build/buildHumanF1Native";
import { HUMAN_F1_NOSTRIL_ADVANCE_PARAMS } from "../f1/HUMAN_F1_NOSTRIL_ADVANCE_PARAMS";
import type { IHumanNostrilAdvanceParams } from "../nostril-advance/IHumanNostrilAdvanceParams";

/**
 * Resolve the actual F1 calibration once for this original assembly/source-bank lifetime.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A single original reader supplies complete and tape-only native builders; candidates never prepare the fixed original calipers again.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One closed owner captures originals and calibration, exposing the existing full and narrow source operations.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No global cache, mesh, partial figure, hidden numerical solve or replacement calibration/source pairing exists.
 * @evidence contracts/development/common.md#meaningful-documentation Names borrowed immutable lifetime and reports actual source-read attempts and milliseconds separately from candidate costs.
 * @evidence contracts/development/implementation.md#efficient-algorithms The fixed21 caliper reads and original projection Point0/axis2 attempts are prepared once and reported separately; candidate work remains in the requested builder scope.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Complete assembly and every solver candidate reuse the same prepared original calibration.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The caller-owned closures retain only one bounded original bank/calibration and are released together.
 */
export function humanF1NativeLawPrepare(
  original: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
  eyeParams: IHumanEyeConstructionParams = HUMAN_F1_EYE_PARAMS,
  nostrilAdvance: IHumanNostrilAdvanceParams = HUMAN_F1_NOSTRIL_ADVANCE_PARAMS,
): IAutoMovieHumanF1NativeLaw.IPrepared {
  const began: number = performance.now();
  let nativeSourceReadAttempts: number = 0;
  const {
    fields,
    projectionOwner,
  }: AutoMovieHumanF1NativeCalibration.IReference =
    humanF1NativeCalibrationReadReference(original, originals, (): void => {
      nativeSourceReadAttempts++;
    });
  const breastProjection: AutoMovieHumanF1BreastProjection.IPrepared =
    humanF1BreastProjectionPrepare(original, originals);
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
        );
      if (result.scope !== "tapes")
        throw new Error("tape native builder returned another scope");
      return { trunk: result.trunk, breast: result.breast };
    },
  };
}
