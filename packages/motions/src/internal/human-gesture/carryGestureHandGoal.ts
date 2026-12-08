import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanGestureStroke,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { humanFrameTurn } from "../reference-frames/humanFrameTurn";
import type { IGestureCarryInput } from "./IGestureCarryInput";
import type { IGestureStrokeBend } from "./IGestureStrokeBend";

/**
 * A hand's goal in the heading frame, carried with the body's tilt and the
 * spine's bend.
 *
 * @param goal The goal in the heading frame.
 * @param input The posture the goal is read on, and the spine's bend measured
 *   once per plan, if any.
 * @param posed Whether the gesture's goal already reads the posed trunk.
 * @returns The goal carried with the posture's tilt and the bend, or `goal`
 *   itself when neither moves it.
 */
export function carryGestureHandGoal(
  goal: IAutoMovieMotionHumanGestureStroke.IHand,
  input: IGestureCarryInput,
  posed: boolean,
): IAutoMovieMotionHumanGestureStroke.IHand {
  // A place of the air is named in the body's heading frame; a body not
  // upright carries it with its upper trunk. A tilt of the whole posture
  // (a prone swimmer, a leaning rider) turns the goal about the root by the
  // posture's pitch and roll beyond its heading, read at every instant from
  // the posture alone. A bend of the spine (a trunk bent over a hand that
  // bears) moves the chest off the tilted trunk too, where the bent trunk
  // brought the head into the place (a wave over a braced hand, the head
  // 5.8 mm inside the waving hand): that bend is measured once per plan, on
  // the posture the gesture is entered on (`bend`), and carried in the
  // heading frame. Pointing and self-touch already read the posed trunk.
  if (posed) return goal;
  const heading: IAutoMovieQuaternion = humanPostureHeading(input.base);
  const tilt: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    heading,
    AutoMovieEngineQuaternion.inverse(humanFrameTurn(input.base.yaw)),
  );
  const bent: IGestureStrokeBend | undefined = input.bend;
  if (
    AutoMovieEngineQuaternion.angle(
      tilt,
      AutoMovieEngineQuaternion.identity(),
    ) < 1e-9 &&
    bent === undefined
  )
    return goal;
  const root: IAutoMovieVector3 = input.base.root;
  let point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    root,
    AutoMovieEngineQuaternion.rotateVector(
      tilt,
      AutoMovieEngineVector3.subtract(goal.point, root),
    ),
  );
  let rotation: IAutoMovieQuaternion | undefined =
    goal.rotation === undefined
      ? undefined
      : AutoMovieEngineQuaternion.multiply(tilt, goal.rotation);
  if (bent !== undefined) {
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(heading),
      AutoMovieEngineVector3.subtract(point, root),
    );
    point = AutoMovieEngineVector3.add(
      root,
      AutoMovieEngineQuaternion.rotateVector(
        heading,
        AutoMovieEngineVector3.add(
          bent.to,
          AutoMovieEngineQuaternion.rotateVector(
            bent.rotation,
            AutoMovieEngineVector3.subtract(local, bent.from),
          ),
        ),
      ),
    );
    if (rotation !== undefined)
      rotation = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(heading, bent.rotation),
          AutoMovieEngineQuaternion.inverse(heading),
        ),
        rotation,
      );
  }
  return {
    ...goal,
    point,
    ...(rotation === undefined ? {} : { rotation }),
  };
}
