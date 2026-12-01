import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_CLEARANCE_SUBJECTS_ORIGIN } from "./HUMAN_CLEARANCE_SUBJECTS_ORIGIN";
import { humanClearanceSubjectsYawed } from "./humanClearanceSubjectsYawed";

/*
 * The scene's obstacles as convex prisms in the world at a film second: each
 * footprint's corners at its bottom and its top, placed by its motion when it
 * moves. An obstacle is a wall, a counter or a parked car: hard all through.
 */
export function humanClearanceSubjectsObstacles(
  scene: readonly IAutoMovieMotionHumanObstacle[],
  film: number,
): readonly IAutoMovieMotionHumanColliders.IExternal[] {
  return scene.map(
    (
      obstacle: IAutoMovieMotionHumanObstacle,
    ): IAutoMovieMotionHumanColliders.IExternal => {
      const moved: IAutoMovieMotionHumanObstacle.IMotionResult | undefined =
        obstacle.motion?.(film);
      const pose: IAutoMovieRigidTransform =
        moved === undefined
          ? { position: HUMAN_CLEARANCE_SUBJECTS_ORIGIN, rotation: AutoMovieEngineQuaternion.identity() }
          : {
              position: moved.position,
              rotation: humanClearanceSubjectsYawed(moved.yaw),
            };
      const points: IAutoMovieVector3[] = [
        ...obstacle.footprint.map(
          (corner: IAutoMovieVector3): IAutoMovieVector3 => ({
            x: corner.x,
            y: obstacle.bottom,
            z: corner.z,
          }),
        ),
        ...obstacle.footprint.map(
          (corner: IAutoMovieVector3): IAutoMovieVector3 => ({
            x: corner.x,
            y: obstacle.top,
            z: corner.z,
          }),
        ),
      ];
      return {
        subject: obstacle.subject,
        part: "prism",
        pose,
        shapes: [
          {
            id: obstacle.subject,
            material: "obstacle",
            transform: {
              position: HUMAN_CLEARANCE_SUBJECTS_ORIGIN,
              rotation: AutoMovieEngineQuaternion.identity(),
            },
            kind: "hull",
            points,
          },
        ],
        rigid: true,
      };
    },
  );
}
