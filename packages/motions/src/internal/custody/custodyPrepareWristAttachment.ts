import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMoviePose,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanWristAttachment } from "../object-grips/prepareHumanWristAttachment";

/**
 * Bind the frames that a wrist-fitted in-hand move uses during custody.
 */
export function custodyPrepareWristAttachment(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: AutoMovieHumanSide,
): (pose: IAutoMoviePose) => IAutoMovieMotionHumanCustody.IWristAttachment {
  const wrist: AutoMovieHumanoidBone = `${side}Hand`;
  const socket = body.surfaces.sockets[side === "left"
    ? "gripLeft"
    : "gripRight"];
  const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    wrist,
    socket.bone,
  ]);
  const attach: ReturnType<typeof prepareHumanWristAttachment> =
    prepareHumanWristAttachment(body, side);
  return (
    pose: IAutoMoviePose,
  ): IAutoMovieMotionHumanCustody.IWristAttachment =>
    attach(bones(pose));
}
