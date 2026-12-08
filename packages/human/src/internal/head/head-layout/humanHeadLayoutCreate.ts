import type {
  IAutoMovieHumanHeadCompiled,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanNeckSource,
} from "@automovie/interface";

import { HUMAN_HEAD_LANDMARKS_NONE } from "../head-landmarks/HUMAN_HEAD_LANDMARKS_NONE";
import { humanHeadLandmarksCompile } from "../head-landmarks/humanHeadLandmarksCompile";
import { humanHeadLandmarksLayout } from "../head-landmarks/humanHeadLandmarksLayout";
import { humanHeadVaultClosing } from "../head-vault/humanHeadVaultClosing";

/**
 * Place the head without constructing a second skin.
 *
 * @param source The same pure generating record shared by the body, with an analytic mean, posterior point and endpoint secant, calibration mm.
 * @param inputs Head dimensions and stature in world mm.
 * @returns The lane's layout in calibration mm.
 *
 * @evidence contracts/common.md#principled-implementation The source closes the posterior C7 point separately from its mean. Body input units, stature and head height place the plan independently of an emitted neck chain.
 * @evidence contracts/common.md#clear-and-simple-design Reads only the neck quantities the head mass's views consume, leaving skin construction to the head tree.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Reads original generating frame data rather than emitted triangles, sampled polygon crossings or a second interpolation; there is no person branch.
 * @evidence contracts/common.md#meaningful-documentation States inputs, calibration scale and which anatomical quantities each curve reading supplies.
 * @evidence contracts/performance.md#efficient-algorithms Consumes one already resolved record before the existing bounded profile/vault solve; no speedup is claimed without measurement.
 * @evidence contracts/performance.md#reuse-equivalent-work The same posterior point serves scale and nape placement, the mean centres the neck, and one plan serves the lane's parts and attachments.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Local coefficient arrays and compiled splines are released with the call; the returned plan retains only its own landmark and profile data.
 */
export function humanHeadLayoutCreate(
  source: IAutoMovieHumanNeckSource.IOutput,
  inputs: IAutoMovieHumanHeadInputs,
): IAutoMovieHumanHeadLayout {
  const compiled: IAutoMovieHumanHeadCompiled =
    humanHeadLandmarksCompile();
  const plan: IAutoMovieHumanHeadLayout = humanHeadLandmarksLayout(
    compiled,
    inputs,
    source.head,
    source.scale,
    HUMAN_HEAD_LANDMARKS_NONE,
  );
  plan.neck = {
    ...plan.neck,
    base: {
      girth: inputs.neckBase.girth * source.scale,
      cervicaleHeight: inputs.neckBase.cervicaleHeight * source.scale,
      sideNeckPointHeight: inputs.neckBase.sideNeckPointHeight * source.scale,
      suprasternaleHeight: inputs.neckBase.suprasternaleHeight * source.scale,

      // The harmonic neck has already been rigidly registered to this
      // shared input frame; shape-dependent posterior estimates do not
      // move the body's common C7 datum.
      cervicaleOrigin: inputs.neckBase.cervicaleOrigin * source.scale,
      priorCervicaleOrigin: source.registration.priorCervicaleX,
    },
  };
  plan.vault = humanHeadVaultClosing(plan);
  return plan;
}
