import type {
  IAutoMovieMotionProfileJerkLimited,
  IAutoMovieMotionProp,
} from "@automovie/interface";

import { AutoMovieMotionProp } from "./AutoMovieMotionProp";

/** Actions driven by one motor on an articulated machine. */
export namespace AutoMovieMotionMachine {
  /** A bounded motor stroke on a rig with authored follower couplings. */
  export interface IStroke<Link extends string>
    extends Omit<IAutoMovieMotionProp.IArticulateProps<Link>, "tracks"> {
    /** Motor joint, in degrees for a hinge or metres for a slide. */
    motor: Link;

    /** Rest-to-rest travel and drive limits in the motor joint's units. */
    stroke: Omit<IAutoMovieMotionProfileJerkLimited, "type">;
  }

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
    props: IStroke<Link>,
  ): IAutoMovieMotionProp.ISuccess<Link> | IAutoMovieMotionProp.IFailure {
    return AutoMovieMotionProp.articulate({
      entity: props.entity,
      placement: props.placement,
      tracks: [
        { link: props.motor, profile: { ...props.stroke, type: "jerk-limited" } },
      ],
    });
  }
}
