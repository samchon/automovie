import type {
  IAutoMovieHumanHeadLandmarks,
  IAutoMovieHumanHeadLayout,
} from "@automovie/interface";

import { readHumanQuinticShare } from "../../shape-curves/readHumanQuinticShare";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";
import { humanHeadVaultCranialWidth } from "../head-vault/humanHeadVaultCranialWidth";

/**
 * The front-view silhouette L's half width at a height: the parts merged onto
 * the head mass add to it (the zygoma at the zygion).
 *
 * @param plan The landmark skeleton.
 * @param y Height, mm.
 */
export function humanHeadMassPartHalfWidth(
  plan: IAutoMovieHumanHeadLayout,
  y: number,
): number {
  const base: number = HUMAN_HEAD_PRIOR_PRIOR.frame.base;
  const m: IAutoMovieHumanHeadLandmarks = plan.landmarks;
  const tragion: number = m.tragion[1];
  if (y >= tragion)
    return (plan.breadth / 2) * humanHeadVaultCranialWidth(plan, y);
  const t: number = (plan.breadth / 2) * base;
  const go: number = m.gonion[1];
  if (y >= go)
    return (
      t +
      (plan.mandibularWidth - t) *
        readHumanQuinticShare(
          (tragion - y) / Math.max(1, tragion - go),
        )
    );
  return (
    plan.mandibularWidth +
    (plan.neck.radius - plan.mandibularWidth) *
      readHumanQuinticShare(
        (go - y) / Math.max(1, go - plan.y0),
      )
  );
}
