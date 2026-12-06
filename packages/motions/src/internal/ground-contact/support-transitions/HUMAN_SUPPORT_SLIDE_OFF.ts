import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { GET_UP_POSES } from "../../floor-support/recovery/GET_UP_POSES";
import { humanSupportContactsOn } from "./humanSupportContactsOn";
import { HUMAN_SUPPORT_CONTACTS_FEET } from "./HUMAN_SUPPORT_CONTACTS_FEET";
import { HUMAN_SUPPORT_SLIDE_OFF_SEATED } from "./HUMAN_SUPPORT_SLIDE_OFF_SEATED";

/**
 * The slide-off preset: seated upright on a table's edge with the seat and the
 * hands beside it half a forearm and hand's length back from the edge, the feet
 * down to the floor, standing. Each of its 3 stances takes the planner's
 * `SECONDS`, 1 s, so about 3 s (provisional: no timing study). Passed as
 * `support`'s `stances`; the `slideOff` row of `HumanSupportRows` reads it.
 */
export const HUMAN_SUPPORT_SLIDE_OFF: IAutoMovieMotionHumanSupport.IPreset = {
  stances: [
    {
      contacts: [
        humanSupportContactsOn("seat", -0.5),
        humanSupportContactsOn("leftHand", -0.5),
        humanSupportContactsOn("rightHand", -0.5),
      ],
      prefer: HUMAN_SUPPORT_SLIDE_OFF_SEATED,
    },
    {
      contacts: [
        humanSupportContactsOn("seat", -0.5),
        humanSupportContactsOn("leftHand", -0.5),
        humanSupportContactsOn("rightHand", -0.5),
        ...HUMAN_SUPPORT_CONTACTS_FEET,
      ],
      prefer: HUMAN_SUPPORT_SLIDE_OFF_SEATED,
    },
    { contacts: HUMAN_SUPPORT_CONTACTS_FEET, prefer: GET_UP_POSES.stood },
  ],
};
