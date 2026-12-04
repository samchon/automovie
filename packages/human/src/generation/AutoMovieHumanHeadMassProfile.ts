import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";

import * as implementation from "../internal/head/humanHeadMassProfile";

/** Existing shape laws shared by original mass authoring and its public template readers, without constructing another source. */
export namespace AutoMovieHumanHeadMassProfile {
  /** Preserve the existing bounded Lame-diagonal to conic-shoulder convention. */
  export function shoulder(n: number): number {
    return implementation.shoulder(n);
  }

  /** Level planes drift from the neck's own axis to the skull's; they never tilt across the jaw. */
  export function centreAt(plan: IAutoMovieHumanHeadLayout, y: number): number {
    return implementation.centreAt(plan, y);
  }

  /** Preserve the existing C2 quintic blend, including its closed unit-interval clamp. */
  export function smooth(u: number): number {
    return implementation.smooth(u);
  }
}
