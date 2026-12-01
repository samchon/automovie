import type {
  IAutoMovieMotionProfile,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionAttitude } from "../AutoMovieEngineMotionAttitude";
import { AutoMovieEngineMotionProfile } from "../AutoMovieEngineMotionProfile";

/*
 * The eigenaxis rotation from one attitude to another (Wie 2008, section 7.3):
 * the one fixed axis and angle between them, the angle run on the double-S
 * profile.
 */
export function slewAttitude(
  props: AutoMovieEngineMotionAttitude.ISlew,
): AutoMovieEngineMotionAttitude.ISlewPlan {
  const start: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    props.from,
  );
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      props.to,
      AutoMovieEngineQuaternion.inverse(start),
    ),
  );
  const sign: number = turn.w < 0 ? -1 : 1;
  const sine: number = Math.hypot(turn.x, turn.y, turn.z);
  const axis: IAutoMovieVector3 =
    sine === 0
      ? { x: 0, y: 1, z: 0 }
      : AutoMovieEngineVector3.scale(turn, sign / sine);
  const angle: number =
    (2 * Math.atan2(sine, sign * turn.w)) / AutoMovieEngineQuaternion.DEG2RAD;
  const profile: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare({
      type: "jerk-limited",
      from: 0,
      to: angle,
      start: props.start,
      rate: props.rate,
      acceleration: props.acceleration,
      jerk: props.jerk,
    });
  return {
    from: profile.start,
    to: profile.end,
    angle,
    at: (seconds: number): AutoMovieEngineMotionAttitude.IState => {
      const state: IAutoMovieMotionProfile.IState = profile.at(seconds);
      return {
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.fromAxisAngle(axis, state.value),
            start,
          ),
        ),
        angularVelocity: AutoMovieEngineVector3.scale(
          axis,
          state.rate * AutoMovieEngineQuaternion.DEG2RAD,
        ),
      };
    },
  };
}
