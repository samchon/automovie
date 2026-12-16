import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { humanBodyFrameCreate } from "../../kinematics/body-frame/humanBodyFrameCreate";
import { humanHeadAnatomyResolve } from "../head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";

/**
 * Resolve identity and shared neck context from actual supplied/resolved inputs.
 *
 * The ankle-relative C7 datum precedes either source. A whole-section
 * anterior maximum does not locate the midsagittal front neck point.
 * Its X is instead a dependent point of the common base-path family,
 * whose public tape is closed explicitly after the normal definition.
 *
 * The standalone operation can adjust the neck measurements independently
 * of the authored head. A joint body preparation supplies the head it resolved
 * against the same observations.
 */
export function humanHeadInputsOf(
  parameters: IAutoMovieHumanParameters,
  anatomy: IAutoMovieHumanBodyMeasures,
  sex: number,
  fat: number,
  head: IAutoMovieHumanHeadInputs["head"] = humanHeadAnatomyResolve(parameters),
): IAutoMovieHumanHeadInputs {
  const cervicale: number = humanBodyFrameCreate(anatomy, 1).cervicale;
  return {
    head,
    height: anatomy.stature,
    neckLength: neckLength(head.height, anatomy),
    neck: anatomy.neckCircumference,
    neckBase: {
      girth: anatomy.neckBaseCircumference,
      cervicaleHeight: anatomy.cervicaleHeight,
      sideNeckPointHeight: anatomy.sideNeckPointHeight,
      suprasternaleHeight: anatomy.suprasternaleHeight,
      cervicaleOrigin: cervicale,
    },
    sex,
    fat,
  };
}

/**
 * The neck length the head's seat is placed by: the length that stands the
 * head's seat (the neck chain's top, `ratios.neck` times the length under the
 * menton) at the person's cervicale height (ANSUR II cervicale height,
 * standing), since on the ANSUR II means the menton stands only a few
 * millimetres over the cervicale; never below the menton. This internal
 * parameter inverts the seat equation; published C7-to-tragion and anterior
 * neck lengths have different endpoints and are not this parameter.
 * The same already-resolved head/body inputs replace duplicate resolutions.
 * Parameter headHeight: Resolved head height, world mm.
 * Parameter anatomy: Same resolved public/default body measures, world mm.
 * Returns: The internal neck length, world mm.
 */
function neckLength(
  headHeight: number,
  anatomy: IAutoMovieHumanBodyMeasures,
): number {
  const menton: number = anatomy.stature - headHeight;
  const cervicale: number = anatomy.cervicaleHeight;
  return Math.max(0, (menton - cervicale) / HUMAN_HEAD_PRIOR_PRIOR.ratios.neck);
}
