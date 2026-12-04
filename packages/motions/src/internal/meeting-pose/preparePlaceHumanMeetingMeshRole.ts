import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/** Place the role's metres in the meeting frame, rotating its shift alone. */
export function preparePlaceHumanMeetingMeshRole(
  frame: IAutoMovieMotionHumanFrame,
): (
  local: IAutoMovieMotionHumanMeeting.IMeshRole,
) => IAutoMovieMotionHumanMeeting.IMeshRole {
  const turned: IAutoMovieMotionHumanFrame = {
    origin: { x: 0, y: 0, z: 0 },
    yaw: frame.yaw,
  };
  const place: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFramePoint(frame);
  const shift: (local: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFramePoint(turned);
  return (
    local: IAutoMovieMotionHumanMeeting.IMeshRole,
  ): IAutoMovieMotionHumanMeeting.IMeshRole => {
    const joints: readonly (IAutoMovieVector3 | undefined)[] =
      local.joints.map(
        (point: IAutoMovieVector3 | undefined): IAutoMovieVector3 | undefined =>
          point === undefined ? undefined : place(point),
      );
    const limbs: IAutoMovieMotionHumanPosture.LimbGoals = {};
    for (const [limb, goal] of Object.entries(local.limbs) as [
      AutoMovieHumanLimb,
      IAutoMovieHumanLimbGoal,
    ][])
      limbs[limb] = {
        point: place(goal.point),
        bend: place(goal.bend),
      };
    return {
      joints,
      shift: shift(local.shift),
      limbs,
    };
  };
}
