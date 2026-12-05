import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { ICrutchWalkTrajectoryAdvance } from "./ICrutchWalkTrajectoryAdvance";
import { CRUTCH_WALK_TRAJECTORY_LIFT } from "./CRUTCH_WALK_TRAJECTORY_LIFT";

/** The shared frame between the two planted poses of one advance. */
export function prepareAdvancing(
  share: (u: number) => number,
): (
  move: ICrutchWalkTrajectoryAdvance,
  ratio: number,
  blend: number,
) => IAutoMovieRigidTransform {
  return (
    move: ICrutchWalkTrajectoryAdvance,
    ratio: number,
    blend: number,
  ): IAutoMovieRigidTransform => {
    const position: IAutoMovieVector3 = move.position(blend);
    return {
      position: {
        ...position,
        y:
          position.y +
          CRUTCH_WALK_TRAJECTORY_LIFT * share(2 * Math.min(ratio, 1 - ratio)),
      },
      rotation: move.rotation(blend),
    };
  };
}
