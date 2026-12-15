import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";

import { humanHeadMassProfileCentreAt } from "../../../internal/head/head-mass-profile/humanHeadMassProfileCentreAt";
import { humanHeadMassProfileShoulder } from "../../../internal/head/head-mass-profile/humanHeadMassProfileShoulder";
import { readHumanQuinticShare } from "../../../internal/shape-curves/readHumanQuinticShare";

/** Existing shape laws shared by original mass authoring and its public template readers, without constructing another source. */
export namespace AutoMovieHumanHeadMassProfile {
  /** Preserve the existing bounded Lame-diagonal to conic-shoulder convention. */
  export function shoulder(n: number): number {
    return humanHeadMassProfileShoulder(n);
  }

  /** Level planes drift from the neck's own axis to the skull's; they never tilt across the jaw. */
  export function centreAt(plan: IAutoMovieHumanHeadLayout, y: number): number {
    return humanHeadMassProfileCentreAt(plan, y);
  }

  /** Preserve the existing C2 quintic blend, including its closed unit-interval clamp. */
  export function smooth(u: number): number {
    return readHumanQuinticShare(u);
  }
}
