import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type {
  AutoMovieCoreMotionSampling,
} from "../../../motion/interpolation/AutoMovieCoreMotionSampling";
import { smoothstep } from "../../unit-step/smoothstep";
import { deadPosition } from "./deadPosition";
import { prepareDeadRotation } from "./prepareDeadRotation";
import { prepareDeadSeconds } from "./prepareDeadSeconds";

/**
 * Smooths one rigid frame's cut as `prepareDeadBlend` smooths a pose's.
 *
 * Use it for a prop or a root. Where the incoming rate is known use
 * `prepareInertialTransform`. No refusal.
 *
 * Skill and seed change nothing here.
 *
 * Follows Holden 2023, "Dead Blending".
 *
 * @param props The outgoing state, the fade and the halflife.
 * @returns The frame for the seconds since the cut and the incoming frame
 *   then, metres.
 */
export function prepareDeadTransform(
  props: AutoMovieCoreMotionSampling.IDeadTransform,
): (t: number, frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  const { source, duration } = props;
  const extrapolate = prepareDeadSeconds(props.halflife);
  const rotate = prepareDeadRotation(
    source.transform.rotation,
    source.angularVelocity,
  );
  return (t, frame) => {
    if (t <= 0) return source.transform;
    if (t >= duration) return frame;
    const seconds = extrapolate(t);
    const fade: number = smoothstep(t / duration);
    return {
      position: deadPosition(
        source.transform.position,
        source.velocity,
        seconds,
        frame.position,
        fade,
      ),
      rotation: rotate(seconds, frame.rotation, fade),
    };
  };
}
