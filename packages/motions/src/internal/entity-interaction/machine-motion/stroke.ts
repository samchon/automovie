import type { IAutoMovieMotionProp } from "@automovie/interface";

import type { AutoMovieMotionMachine } from "../../../primitives/entity/machine/AutoMovieMotionMachine";
import { articulate } from "../prop-motion/articulate";
import { announceStroke } from "./announceStroke";

/**
 * Move a drawbridge hinge, engine crank or straight-rail carriage between
 * stops. The placed rig supplies the hinge or slide axis and each follower's
 * coupling. Only the motor receives a track.
 *
 * @throws {Error} When the motion profile refuses the stroke.
 */
export function stroke<Link extends string>(
  props: AutoMovieMotionMachine.IStroke<Link>,
): IAutoMovieMotionProp.IArticulateResult<Link> {
  const result: IAutoMovieMotionProp.IArticulateResult<Link> = articulate({
    entity: props.entity,
    placement: props.placement,
    tracks: [
      {
        link: props.motor,
        profile: { ...props.stroke, type: "jerk-limited" },
      },
    ],
  });
  return props.announce ? announceStroke(result) : result;
}
