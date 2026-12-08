import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IAngles } from "./IAngles";

/** The joints a duck bows, each with its angles in a posture. */
export const BOWED: readonly {
  bone: AutoMovieHumanoidBone;
  angles: (posture: IAutoMovieMotionHumanPosture) => IAngles | undefined;
}[] = [
  { bone: "spine", angles: (posture) => posture.joints.spine },
  { bone: "chest", angles: (posture) => posture.joints.chest },
  { bone: "upperChest", angles: (posture) => posture.joints.upperChest },
  { bone: "neck", angles: (posture) => posture.joints.neck },
  { bone: "head", angles: (posture) => posture.joints.head },
];
