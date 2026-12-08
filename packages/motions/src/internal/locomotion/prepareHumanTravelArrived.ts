import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";

/**
 * The entry a travel's walk leaves at its arrival, for the stand that follows
 * it: the walk's last posture and its solved pose, each foot planted where
 * the walk put it down, and nothing moving, since a walk ends at rest.
 */
export function prepareHumanTravelArrived(
  context: IAutoMovieMotionHumanActionContext,
): (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanActionContext["entry"] {
  const entry: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  function foot(
    was: IAutoMovieMotionHumanActionContext["entry"]["feet"][AutoMovieHumanSide],
    leg: IAutoMovieMotionHumanPosture["limbs"]["leftLeg"],
  ): IAutoMovieMotionHumanActionContext["entry"]["feet"][AutoMovieHumanSide] {
    return {
      ...was,
      ankle: leg?.point ?? was.ankle,
      rotation: leg?.rotation ?? was.rotation,
      planted: true,
      velocity: still,
      acceleration: still,
      spin: still,
    };
  }
  return (posture) => ({
    ...entry,
    posture,
    pose: resolve(posture).pose,
    velocity: { ...entry.velocity, linear: still },
    feet: {
      left: foot(entry.feet.left, posture.limbs.leftLeg),
      right: foot(entry.feet.right, posture.limbs.rightLeg),
    },
  });
}
