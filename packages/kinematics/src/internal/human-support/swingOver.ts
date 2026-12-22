import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Ease,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Swing a hand from one place to the next, `lift` metres over the straight way halfway. */
export function swingOver(
  from: IAutoMovieRigidTransform, to: IAutoMovieRigidTransform, lift: number, share: number,
): IAutoMovieRigidTransform {
  const move: number = Ease.smootherstep(share);
  const arch: number = 4 * share * (1 - share);
  return {
    position: V.addScaled(V.prepareLerp(from.position, to.position)(move), { x: 0, y: 1, z: 0 }, lift * arch ** 2),
    rotation: Q.prepareSlerp(from.rotation, to.rotation)(move),
  };
}
