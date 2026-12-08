import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The same borrowed placement, current knee and optional fresh contact goal
 * fields.
 */
export function formHumanLegGoal(
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  bend: IAutoMovieVector3,
  contact: IAutoMovieVector3 | undefined,
): IAutoMovieHumanLimbGoal {
  return {
    point,
    rotation,
    bend,
    ...(contact === undefined ? {} : { planted: true, contact }),
  };
}
