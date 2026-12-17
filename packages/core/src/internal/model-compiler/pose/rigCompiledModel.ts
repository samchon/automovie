import type {
  IAutoMovieAffordance,
  IAutoMovieArticulatedRig,
} from "@automovie/interface";

import { lowerArticulations } from "../../entity-preparation/lowerArticulations";
import { lowerContacts } from "../../entity-preparation/lowerContacts";
import { IDENTITY_TRANSFORM } from "../../keyframes/motion-sampling/IDENTITY_TRANSFORM";

/** The link that no joint moves. */
export const MODEL_ROOT_LINK = "";

/**
 * A compiled model's joints as Core's articulated rig: one link for each joint,
 * named by it, at its frame.
 */
export function rigCompiledModel(
  id: string,
  affordances: readonly IAutoMovieAffordance[],
): IAutoMovieArticulatedRig {
  return {
    id,
    bones: [
      {
        bone: MODEL_ROOT_LINK,
        parent: null,
        rest: IDENTITY_TRANSFORM,
        joint: { type: "fixed" },
      },
      ...lowerContacts(
        { link: MODEL_ROOT_LINK, frame: IDENTITY_TRANSFORM },
        lowerArticulations(affordances),
        [],
      ).bones,
    ],
  };
}
