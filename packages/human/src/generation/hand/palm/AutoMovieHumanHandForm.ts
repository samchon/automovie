import type { IAutoMovieHumanHandForm } from "@automovie/interface";

import { humanHandForm } from "../../../internal/hand/hand-form/humanHandForm";
import { humanHandFormOmega } from "../../../internal/hand/hand-form/humanHandFormOmega";

/**
 * The hand as one form in its own axes, shared by every person and mapped to
 * each by `AutoMovieHumanHandMap`: the heel and palm skin, the thenar joined
 * to the palm's last ring, the digits' laws and the webs that part them.
 */
export namespace AutoMovieHumanHandForm {
  /** Prepare the fixed hand form for one construction. */
  export function form(): IAutoMovieHumanHandForm {
    return humanHandForm();
  }

  /**
   * Phase on the hand's star of the arm's phase zero. The tube's phase runs from
   * across the hand toward its back, the star's the other way.
   */
  export function omega(): number {
    return humanHandFormOmega();
  }
}
