import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { HumanPhysicalSolePoses } from "./HumanPhysicalSolePoses";
import type { IHumanPhysicalSoleVertex } from "./IHumanPhysicalSoleVertex";

/**
 * Choose one actual lowest vertex in the given anatomical region.
 */
export function findLowestHumanPhysicalSoleVertex(
  points: readonly IHumanPhysicalSoleVertex[],
  poses: HumanPhysicalSolePoses,
  region: NonNullable<IHumanPhysicalSoleVertex["region"]>,
): IHumanPhysicalSoleVertex | undefined {
  let result: IHumanPhysicalSoleVertex | undefined;
  let height: number = Infinity;
  for (const point of points) {
    if (point.region !== region) continue;
    const pose: IAutoMovieRigidTransform = poses[point.bone]!;
    const y: number =
      pose.position.y +
      AutoMovieGeometryQuaternion.rotateVectorY(pose.rotation, point.local);
    if (y < height) {
      result = point;
      height = y;
    }
  }
  return result;
}
