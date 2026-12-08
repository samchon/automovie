import { AutoMovieEngineMotionAttitude } from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionSpacecraft } from "../../../entity/AutoMovieMotionSpacecraft";
import { bindEntityRootMotion } from "../bindEntityRootMotion";

/**
 * Turn a spacecraft in place between two attitudes at rest.
 *
 * @throws {Error} When the turn's motion profile refuses the drive limits.
 * @see AutoMovieEngineMotionAttitude.prepareSlew
 */
export function slew<Link extends string>(
  props: AutoMovieMotionSpacecraft.ISlew<Link>,
): IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>> {
  const position: IAutoMovieVector3 = { ...props.position };
  const { start, end, at }: AutoMovieEngineMotionAttitude.ISlewPlan =
    AutoMovieEngineMotionAttitude.prepareSlew(props.turn);
  return bindEntityRootMotion(props.entity, {
    start,
    end,
    instants: [
      { label: "slewStart", time: start },
      { label: "slewEnd", time: end },
    ],
    at: (time: number): IAutoMovieMotionFrameSample => {
      const { rotation, angularVelocity }: AutoMovieEngineMotionAttitude.IState =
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
