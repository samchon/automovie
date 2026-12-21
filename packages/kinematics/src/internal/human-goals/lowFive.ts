import type {
  IAutoMovieMotionFrameTargetMeeting as Meeting,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IGoalContext } from "./IGoalContext";
import { placeMeeting } from "./placeMeeting";

/** The low five meets halfway between hip levels. Both hands use the same
 * fraction of their measured reach along the line between the performers.
 * The initiator presents an upward palm, the responder strikes downward.
 */
export function lowFive(
  context: IGoalContext, start: number, first: Meeting["meeting"]["roles"][number],
  second: Meeting["meeting"]["roles"][number],
): Frame | undefined {
  return placeMeeting(context, start, "lowFive", first, second);
}
