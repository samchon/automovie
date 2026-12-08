import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanMeeting,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A hand contact's outward normal at the floor direction to its partner.
 */
export function prepareHumanMeetingKindFacing(
  facing: Extract<
    IAutoMovieMotionHumanMeeting.IKindContact,
    { type: "hand" }
  >["facing"],
  right: boolean,
): (forward: IAutoMovieVector3) => IAutoMovieVector3 {
  if (facing === "up") return (): IAutoMovieVector3 => ({ x: 0, y: 1, z: 0 });
  if (facing === "down")
    return (): IAutoMovieVector3 => ({ x: 0, y: -1, z: 0 });
  if (facing === "partner")
    return (forward: IAutoMovieVector3): IAutoMovieVector3 => forward;
  return (forward: IAutoMovieVector3): IAutoMovieVector3 => {
    // The body's left is +X when it faces +Z.
    const left: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
    return right ? left : AutoMovieEngineVector3.scale(left, -1);
  };
}
