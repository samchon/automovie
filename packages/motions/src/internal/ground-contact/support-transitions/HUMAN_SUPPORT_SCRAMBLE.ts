import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { GET_UP_POSES } from "../../floor-support/recovery/GET_UP_POSES";
import { humanSupportContactsOn, HUMAN_SUPPORT_CONTACTS_FEET } from "./HumanSupportContacts";
import { HUMAN_SUPPORT_SCRAMBLE_DATA_HALF_KNEEL } from "./HumanSupportScrambleData";

/**
 * The scramble preset: up onto a ledge, the palms on its top half a forearm and
 * hand's length in from the edge, a knee set onto the top just inside the edge, the other foot up
 * beside it while the hands still bear. Release the hands over the supported
 * knee and foot before standing on both feet.
 */
export const HUMAN_SUPPORT_SCRAMBLE: IAutoMovieMotionHumanSupport.IPreset =
  createScramble();

function createScramble(): IAutoMovieMotionHumanSupport.IPreset {
  /**
   * The knee pad bears inside the top rather than on its edge. All three bearing
   * phases share the same place so the knee stays down through hand release.
   */
  const rightKnee: IAutoMovieMotionHumanSupport.IContact =
    humanSupportContactsOn("rightKnee", 0.1);
  return {
    stances: [
      {
        contacts: [
          ...HUMAN_SUPPORT_CONTACTS_FEET,
          humanSupportContactsOn("leftHand", 0.5),
          humanSupportContactsOn("rightHand", 0.5),
        ],
      },
      {
        contacts: [
          HUMAN_SUPPORT_CONTACTS_FEET[0]!,
          humanSupportContactsOn("leftHand", 0.5),
          humanSupportContactsOn("rightHand", 0.5),
          rightKnee,
        ],
        prefer: HUMAN_SUPPORT_SCRAMBLE_DATA_HALF_KNEEL,
      },
      {
        contacts: [
          humanSupportContactsOn("leftHand", 0.5),
          humanSupportContactsOn("rightHand", 0.5),
          rightKnee,
          humanSupportContactsOn("leftFoot", 0.5),
        ],
        prefer: HUMAN_SUPPORT_SCRAMBLE_DATA_HALF_KNEEL,
      },
      {
        contacts: [rightKnee, humanSupportContactsOn("leftFoot", 0.5)],
        prefer: HUMAN_SUPPORT_SCRAMBLE_DATA_HALF_KNEEL,
        free: ["leftHand", "rightHand"],
        duration: 0.25,
        event: "handsFree",
      },
      {
        contacts: [
          humanSupportContactsOn("leftFoot", 0.5),
          humanSupportContactsOn("rightFoot", 0.5),
        ],
        prefer: GET_UP_POSES.stood,
        duration: 0.75,
        event: "stance3",
      },
    ],
  };
}
