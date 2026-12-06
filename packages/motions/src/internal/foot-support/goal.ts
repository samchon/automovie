import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/** A foot planted where it stands, its knee where it bends. */
export function goal(
  foot: IAutoMovieResolvedBone,
  knee: IAutoMovieResolvedBone,
): IAutoMovieHumanLimbGoal {
  return {
    point: foot.worldPosition,
    bend: knee.worldPosition,
    rotation: foot.worldRotation,
    planted: true,
  };
}
