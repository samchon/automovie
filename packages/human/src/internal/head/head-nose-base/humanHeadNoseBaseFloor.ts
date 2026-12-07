import type {
  IAutoMovieHumanHeadNoseBase,
  IAutoMovieHumanHeadPrior,
} from "@automovie/interface";

import { humanHeadNoseBaseFilleted } from "./humanHeadNoseBaseFilleted";
import { humanHeadNoseBaseLine } from "./humanHeadNoseBaseLine";

/**
 * Height of the nose's base surface over the lip at a point: the lip and the
 * base plane joined by a circle of the base's rounding radius.
 *
 * @param plan The landmark skeleton.
 * @param face The prior's face constants.
 * @param y Height of the point.
 * @param a Distance of the point from the midline, `|z|`.
 * @returns Height in millimetres, zero under the base.
 */
export function humanHeadNoseBaseFloor(
  plan: IAutoMovieHumanHeadNoseBase.IInput,
  face: Pick<IAutoMovieHumanHeadPrior.IFace, "underside">,
  y: number,
  a: number,
): number {
  const [base, fall] = humanHeadNoseBaseLine(plan, face, a);
  return humanHeadNoseBaseFilleted(
    (y - base) / Math.hypot(1, fall),
    plan.columella,
    plan.round,
  );
}
