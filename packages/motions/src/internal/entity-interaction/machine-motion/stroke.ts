import type { IAutoMovieMotionProp } from "@automovie/interface";
import { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";
import type { AutoMovieMotionMachine } from "../../../entity/AutoMovieMotionMachine";

/**
 * Move a drawbridge hinge, engine crank or straight-rail carriage between
 * stops. The placed rig supplies the hinge or slide axis and each follower's
 * coupling. Only the motor receives a track.
 *
 * @param props Placed machine, motor link and jerk-limited stroke.
 * @returns The articulation plan or its joint admission failure.
 * @throws {Error} When the motion profile refuses the stroke.
 */
export function stroke<Link extends string>(
  props: AutoMovieMotionMachine.IStroke<Link>,
): IAutoMovieMotionProp.ISuccess<Link> | IAutoMovieMotionProp.IFailure {
  return AutoMovieMotionProp.articulate({
    entity: props.entity,
    placement: props.placement,
    tracks: [
      {
        link: props.motor,
        profile: { ...props.stroke, type: "jerk-limited" },
      },
    ],
  });
}
