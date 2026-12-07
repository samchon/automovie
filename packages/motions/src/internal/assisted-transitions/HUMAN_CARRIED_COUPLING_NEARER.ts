import type { IAutoMovieMotionHumanCarried } from "@automovie/interface";

import type { Grip } from "./Grip";

/**
 * The nearer grips a bearer takes, in order, where every described hold of
 * `HOLDS` lies beyond its arm: a supporting helper too short to reach the far
 * hip puts the arm round the back of the waist instead, the two-person
 * assist's arm about the waist (St John Ambulance, St Andrew's First Aid and
 * British Red Cross, First Aid Manual, 10th ed., Dorling Kindersley 2014,
 * "Moving a casualty"). A carry absent here has no nearer grip.
 */
export const HUMAN_CARRIED_COUPLING_NEARER: Readonly<
  Partial<Record<IAutoMovieMotionHumanCarried.Carry, readonly Grip[]>>
> = {
  supported: [["wristLeft", "lowerBack"]],
  supportedLeft: [["lowerBack", "wristRight"]],
};
