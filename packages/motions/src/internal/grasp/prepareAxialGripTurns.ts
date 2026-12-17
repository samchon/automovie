import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { prepareHumanGraspHandTurns } from "./prepareHumanGraspHandTurns";

/**
 * Group digit closures by tilt when every collider is invariant under turn.
 *
 * FCL ae86ecd, capsule_capsule-inl.h, represents a capsule by its central
 * segment and radius. Both endpoints stay fixed if its centre and direction
 * lie on the turn axis (local Y here). A sphere needs only a fixed centre.
 * In the hand frame these shapes then have the same geometry at every
 * azimuth. Keep the world wrists distinct for arm fitting and socket checks.
 */
export function prepareAxialGripTurns(
  target: IAutoMovieMotionHumanGrasp.ITarget,
  turns: ReturnType<typeof prepareHumanGraspHandTurns>,
  representative: Map<IAutoMovieMotionHumanHand.IWrist, IAutoMovieMotionHumanHand.IWrist>,
): ReturnType<typeof prepareHumanGraspHandTurns> {
  function parallel(direction: IAutoMovieVector3): boolean {
    const cross: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
      target.axis,
      direction,
    );
    return cross.x === 0 && cross.y === 0 && cross.z === 0;
  }
  for (const { shape, frame } of target.colliders) {
    if (shape.kind !== "capsule" && shape.kind !== "sphere") return turns;
    const world: IAutoMovieRigidTransform =
      AutoMovieCoreRigidTransform.prepareCompose(frame)(shape.transform);
    if (!parallel(AutoMovieCoreVector3.subtract(world.position, target.point)))
      return turns;
    if (shape.kind === "capsule" && !parallel(AutoMovieCoreQuaternion.rotateVector(
      world.rotation, { x: 0, y: 1, z: 0 },
    ))) return turns;
  }
  const first: Map<number, IAutoMovieMotionHumanHand.IWrist> = new Map();
  return (turn: number) => {
    const at: ReturnType<typeof turns> = turns(turn);
    return (tilt: number): IAutoMovieMotionHumanHand.IWrist => {
      const wrist: IAutoMovieMotionHumanHand.IWrist = at(tilt);
      const previous: IAutoMovieMotionHumanHand.IWrist | undefined = first.get(
        tilt,
      );
      if (previous === undefined) first.set(tilt, wrist);
      else representative.set(wrist, previous);
      return wrist;
    };
  };
}
