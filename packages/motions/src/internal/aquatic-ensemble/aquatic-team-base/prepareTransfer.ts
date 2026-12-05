import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3, IAutoMovieQuaternion, IAutoMovieResolvedBone, IAutoMovieHumanLimbGoal } from "@automovie/interface";

/**
 * Turn a limb around the actual palm or sole point as it takes or leaves
 * support.
 */
export function prepareTransfer(
  contact: IAutoMovieVector3,
  facing: IAutoMovieQuaternion,
): (
  end: IAutoMovieResolvedBone,
  bend: IAutoMovieVector3,
  target: IAutoMovieVector3,
  weight: number,
) => IAutoMovieHumanLimbGoal {
  return (
    end: IAutoMovieResolvedBone,
    bend: IAutoMovieVector3,
    target: IAutoMovieVector3,
    weight: number,
  ): IAutoMovieHumanLimbGoal => {
    const rotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(
        end.worldRotation,
        facing,
      )(weight);
    const original: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      end.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(end.worldRotation, contact),
    );
    return {
      point: AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.prepareLerp(original, target)(weight),
        AutoMovieEngineQuaternion.rotateVector(rotation, contact),
      ),
      bend,
      rotation,
      contact,
    };
  };
}
