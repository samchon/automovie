import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { GET_UP_POSES } from "../../floor-support/recovery/GET_UP_POSES";
import { HUMAN_SUPPORT_CONTACTS_FEET } from "./HUMAN_SUPPORT_CONTACTS_FEET";
import { HUMAN_SUPPORT_SCRAMBLE_HALF_KNEEL } from "./HUMAN_SUPPORT_SCRAMBLE_HALF_KNEEL";
import { humanSupportContactsOn } from "./humanSupportContactsOn";

export function createScramble(): IAutoMovieMotionHumanSupport.IPreset {
  /**
   * The knee pad bears inside the top rather than on its edge. All four bearing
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
        prefer: HUMAN_SUPPORT_SCRAMBLE_HALF_KNEEL,
      },
      {
        contacts: [
          humanSupportContactsOn("leftHand", 0.5),
          humanSupportContactsOn("rightHand", 0.5),
          rightKnee,
          humanSupportContactsOn("leftFoot", 0.5),
        ],
        prefer: HUMAN_SUPPORT_SCRAMBLE_HALF_KNEEL,
      },
      {
        contacts: [rightKnee, humanSupportContactsOn("leftFoot", 0.5)],
        prefer: HUMAN_SUPPORT_SCRAMBLE_HALF_KNEEL,
        free: ["leftHand", "rightHand"],
        duration: 0.25,
        event: "handsFree",
      },
      {
        // Keep the knee loaded through the release instant before rising.
        contacts: [rightKnee, humanSupportContactsOn("leftFoot", 0.5)],
        prefer: HUMAN_SUPPORT_SCRAMBLE_HALF_KNEEL,
        free: ["leftHand", "rightHand"],
        duration: 0.125,
        event: "rise",
      },
      {
        contacts: [
          humanSupportContactsOn("leftFoot", 0.5),
          humanSupportContactsOn("rightFoot", 0.5),
        ],
        prefer: GET_UP_POSES.stood,
        duration: 0.625,
        event: "stance3",
      },
    ],
  };
}
