import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";

/**
 * Prepare reading where a foot's three sole sockets are on a posture: the heel, the
 * ball and the toe, heel first, each on the bone it rides, so the toe socket
 * of jointed toes moves with the toes.
 */
export function footPrepareSockets(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanFoot.ISocketsProps, "side">,
): (
  posture?: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanFoot.ISocket[] {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
  );
  const sockets: ReturnType<typeof AutoMovieMotionHumanFoot.prepareDisplayedSockets> =
    AutoMovieMotionHumanFoot.prepareDisplayedSockets(context.body, props.side);
  return (
    posture?: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanFoot.ISocket[] => {
    const pose: IAutoMoviePose =
      posture === undefined ? context.entry.pose : resolve(posture).pose;
    const bones: IAutoMovieResolvedBones = posed(pose);
    return sockets(bones);
  };
}
