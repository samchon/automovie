import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Ease,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { peakShare } from "../human-gait/peakShare";

/**
 * Swing a hand from one place to the next, `lift` metres over the straight way at its peak.
 *
 * @param peak The share of the time at which it is lifted most. Halfway when absent.
 */
export function swingOver(
  from: IAutoMovieRigidTransform, to: IAutoMovieRigidTransform, lift: number, share: number, peak: number = 0.5,
): IAutoMovieRigidTransform {
  const move: number = Ease.smootherstep(share);
  const risen: number = peakShare(share, peak);
  const arch: number = 4 * risen * (1 - risen);
  return {
    position: V.addScaled(V.prepareLerp(from.position, to.position)(move), { x: 0, y: 1, z: 0 }, lift * arch ** 2),
    rotation: Q.prepareSlerp(from.rotation, to.rotation)(move),
  };
}
