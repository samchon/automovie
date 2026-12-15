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
