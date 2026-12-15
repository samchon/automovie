import {
  AutoMovieCoreMotionAttitude,
  type AutoMovieCoreMotionProfile,
  type IAutoMovieCoreKernelError,
} from "@automovie/core";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameSample,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionSpacecraft } from "../../../primitives/entity/aircraft/AutoMovieMotionSpacecraft";
import { bindEntityRootMotion } from "../bindEntityRootMotion";

/**
 * Turn a spacecraft in place between two attitudes at rest.
 *
 * @see AutoMovieCoreMotionAttitude.prepareSlew
 */
export function slew<Link extends string>(
  props: AutoMovieMotionSpacecraft.ISlew<Link>,
): IAutoMovieResult<IAutoMovieMotionEntityPlan<Link>, IAutoMovieCoreKernelError<AutoMovieCoreMotionProfile.ProfileRefusal>, null> {
  const position: IAutoMovieVector3 = { ...props.position };
  const turn: ReturnType<typeof AutoMovieCoreMotionAttitude.prepareSlew> = AutoMovieCoreMotionAttitude.prepareSlew(
    props.turn,
  );
  if (!turn.success) return turn;
  const { start, end, at }: AutoMovieCoreMotionAttitude.ISlewPlan = turn.value;
  return bindEntityRootMotion(props.entity, {
    start,
    end,
    instants: [
      { label: "slewStart", time: start },
      { label: "slewEnd", time: end },
    ],
    at: (time: number): IAutoMovieMotionFrameSample => {
      const { rotation, angularVelocity }: AutoMovieCoreMotionAttitude.IState =
        at(time);
      return {
        transform: { position: { ...position }, rotation },
        angularVelocity,
        velocity: { x: 0, y: 0, z: 0 },
        acceleration: { x: 0, y: 0, z: 0 },
      };
    },
  });
}
