import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import type { ITripod } from "./ITripod";

/**
 * A stance's targets by its contacts' parts.
 */
export function tripodOf(
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
  holding: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
): ITripod {
  const out: ITripod = {};
  contacts.forEach(
    (
      { part }: IAutoMovieMotionHumanSupport.IContact,
      i: number,
    ): void => {
      const target: IAutoMovieMotionHumanBodyFitTypes.ITarget = holding[i]!;
      if (part === "leftKnee" || part === "rightKnee")
        out.knee = out.knee ?? { left: part === "leftKnee", target };
      else if (part === "leftFoot") out.leftFoot = out.leftFoot ?? target;
      else if (part === "rightFoot") out.rightFoot = out.rightFoot ?? target;
      else if (part === "leftHand") out.leftHand = out.leftHand ?? target;
      else if (part === "rightHand") out.rightHand = out.rightHand ?? target;
    },
  );
  return out;
}
