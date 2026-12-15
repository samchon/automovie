import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Turn a wrist about the axis through its material contact.
 *
 * The axis can be a bar, a palm normal or a tool line. As in Drake
 * a09e1934c7ef PositionConstraint, the constrained point is fixed in the
 * end frame. Its origin follows from the site minus the rotated offset.
 */
export function prepareCylinderWrist(
  goal: IAutoMovieHumanLimbGoal,
  rotation: IAutoMovieQuaternion,
  contact: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): (degrees: number) => IAutoMovieHumanLimbGoal {
  const about: ReturnType<typeof AutoMovieCoreQuaternion.prepareAxisAngle> =
    AutoMovieCoreQuaternion.prepareAxisAngle(axis);
  const site: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    goal.point,
    AutoMovieCoreQuaternion.rotateVector(rotation, contact),
  );
  return (degrees: number): IAutoMovieHumanLimbGoal => {
    const turned: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      rotation,
      about(degrees),
    );
    return {
      ...goal,
      rotation: turned,
      point: AutoMovieCoreVector3.subtract(
        site,
        AutoMovieCoreQuaternion.rotateVector(turned, contact),
      ),
    };
  };
}
