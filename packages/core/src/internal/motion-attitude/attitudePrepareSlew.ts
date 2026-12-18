import type {
  IAutoMovieMotionProfile,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionAttitude } from "../../motion/evaluation/AutoMovieCoreMotionAttitude";
import { AutoMovieCoreMotionProfile } from "../../motion/evaluation/AutoMovieCoreMotionProfile";
import type { IAutoMovieCoreKernelError } from "../../motion/evaluation/IAutoMovieCoreKernelError";
import { rotationVectorLog } from "../rotation/rotationVectorLog";

/**
 * Turns a body between two attitudes about one fixed axis, from rest to rest
 * and within its limits.
 */
export function attitudePrepareSlew(
  props: AutoMovieCoreMotionAttitude.ISlew,
): IAutoMovieResult<AutoMovieCoreMotionAttitude.ISlewPlan, IAutoMovieCoreKernelError<AutoMovieCoreMotionProfile.ProfileRefusal>, null> {
  const start: IAutoMovieQuaternion = AutoMovieCoreQuaternion.normalize(
    props.from,
  );
  const turn: IAutoMovieVector3 = rotationVectorLog(
    AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(
        props.to,
        AutoMovieCoreQuaternion.inverse(start),
      ),
    ),
  );
  const radians: number = AutoMovieCoreVector3.length(turn);
  const axis: IAutoMovieVector3 =
    radians === 0
      ? { x: 0, y: 1, z: 0 }
      : AutoMovieCoreVector3.scale(turn, 1 / radians);
  const angle: number = radians / AutoMovieCoreQuaternion.DEG2RAD;
  const about: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle(axis);
  const planned: ReturnType<typeof AutoMovieCoreMotionProfile.prepare> =
    AutoMovieCoreMotionProfile.prepare({
      type: "jerk-limited",
      from: 0,
      to: angle,
      start: props.start,
      rate: props.rate,
      acceleration: props.acceleration,
      jerk: props.jerk,
    });
  if (!planned.success) return planned;
  const profile: IAutoMovieMotionProfile.IPlan = planned.value;
  return {
    ...planned,
    value: {
      start: profile.start,
      end: profile.end,
      angle,
      at: (t: number): AutoMovieCoreMotionAttitude.IState => {
        const state: IAutoMovieMotionProfile.IState = profile.at(t);
        return {
          rotation: AutoMovieCoreQuaternion.normalize(
            AutoMovieCoreQuaternion.multiply(about(state.value), start),
          ),
          angularVelocity: AutoMovieCoreVector3.scale(
            axis,
            state.rate * AutoMovieCoreQuaternion.DEG2RAD,
          ),
        };
      },
    },
  };
}
