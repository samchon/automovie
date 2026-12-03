import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_CLEARANCE_SUBJECTS_ORIGIN } from "./HUMAN_CLEARANCE_SUBJECTS_ORIGIN";
import { prepareHumanClearanceSubjectsYawed } from "./prepareHumanClearanceSubjectsYawed";

/*
 * The scene's obstacles as convex prisms in the world at a film second: each
 * footprint's corners at its bottom and its top, placed by its motion when it
 * moves. An obstacle is a wall, a counter or a parked car: hard all through.
 */
export function prepareHumanClearanceSubjectsObstacles(
  scene: readonly IAutoMovieMotionHumanObstacle[],
): IHumanClearanceObstacleReader {
  const yawed: ReturnType<typeof prepareHumanClearanceSubjectsYawed> =
    prepareHumanClearanceSubjectsYawed();
  const prisms: readonly IPrism[] = scene.map(
    (obstacle: IAutoMovieMotionHumanObstacle): IPrism => {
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
      const shapes: IAutoMovieMotionHumanColliders.IExternal["shapes"] = [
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
      ];
      const still: IAutoMovieRigidTransform = {
        position: HUMAN_CLEARANCE_SUBJECTS_ORIGIN,
        rotation: AutoMovieEngineQuaternion.identity(),
      };
      function read(t: number): IAutoMovieMotionHumanColliders.IExternal {
        const moved: IAutoMovieMotionHumanObstacle.IMotionResult | undefined =
          obstacle.motion?.(t);
        return {
          subject: obstacle.subject,
          part: "prism",
          pose:
            moved === undefined
              ? still
              : {
                  position: moved.position,
                  rotation: yawed(moved.yaw),
                },
          shapes,
          rigid: true,
        };
      }
      return { shapes, read };
    },
  );
  return {
    profile: prisms,
    read: (t: number): readonly IAutoMovieMotionHumanColliders.IExternal[] =>
      prisms.map(
        (prism): IAutoMovieMotionHumanColliders.IExternal => prism.read(t),
      ),
  };
}

export interface IHumanClearanceObstacleReader {
  profile: readonly Pick<IAutoMovieMotionHumanColliders.IFramed, "shapes">[];
  read: (t: number) => readonly IAutoMovieMotionHumanColliders.IExternal[];
}

interface IPrism {
  shapes: IAutoMovieMotionHumanColliders.IFramed["shapes"];
  read: (t: number) => IAutoMovieMotionHumanColliders.IExternal;
}
