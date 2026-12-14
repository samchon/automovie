import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Rotate a wrist about the bar through the grip, keeping its material point. */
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
