import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { GET_UP_POSES } from "../../floor-support/recovery/GET_UP_POSES";
import { HUMAN_SUPPORT_CONTACTS_FEET } from "./HUMAN_SUPPORT_CONTACTS_FEET";
import { humanSupportContactsOn } from "./humanSupportContactsOn";

/**
 * The stances of a slide off a table's edge: the seat and the palms beside it
 * half a forearm and hand's length back from the edge, then the feet on the floor
 * too, then standing.
 */
export const HUMAN_SUPPORT_SLIDE_OFF: IAutoMovieMotionHumanSupport.IPreset = {
  stances: [
    {
      contacts: [
        humanSupportContactsOn("seat", -0.5),
        humanSupportContactsOn("leftHand", -0.5),
        humanSupportContactsOn("rightHand", -0.5),
      ],
    },
    {
      contacts: [
        humanSupportContactsOn("seat", -0.5),
        humanSupportContactsOn("leftHand", -0.5),
        humanSupportContactsOn("rightHand", -0.5),
        ...HUMAN_SUPPORT_CONTACTS_FEET,
      ],
    },
    { contacts: HUMAN_SUPPORT_CONTACTS_FEET, prefer: GET_UP_POSES.stood },
  ],
};
