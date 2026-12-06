import type {
  IAutoMoviePhysicalProfile,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { dot, subtract } from "../vectors/vector3";
import type { IPhysicalStanceHipTrunkMoment } from "./IPhysicalStanceHipTrunkMoment";

export function preparePhysicalStanceHipInertia(
  profile: Pick<IAutoMoviePhysicalProfile, "segments">,
): (
  segments: readonly AutoMovieEngineXpbdBody[],
  center: IAutoMovieVector3,
) => number {
  const axes: readonly IAutoMovieVector3[] = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 0, z: 1 },
  ];
  return (
    segments: readonly AutoMovieEngineXpbdBody[],
    center: IAutoMovieVector3,
  ): number => {
    const parts: (IPhysicalStanceHipTrunkMoment & { squared: number })[] = [];
    for (const [index, segment] of profile.segments.entries()) {
      const rigid: AutoMovieEngineXpbdBody | undefined = segments[index];
      if (!rigid) continue;
      const turned: IAutoMovieQuaternion = inverse(
        multiply(
          rigid.rotation(),
          segment.inertiaRotation,
        ),
      );
      const arm: IAutoMovieVector3 = subtract(
        rigid.worldCom(),
        center,
      );
      parts.push({
        segment,
        turned,
        arm,
        squared: dot(arm, arm),
      });
    }
    let total: number = 0;
    for (const axis of axes)
      for (const { segment, turned, arm, squared } of parts) {
        const local: IAutoMovieVector3 =
          rotateVector(turned, axis);
        const along: number = dot(arm, axis);
        total +=
          segment.inertia.x * local.x * local.x +
          segment.inertia.y * local.y * local.y +
          segment.inertia.z * local.z * local.z +
          segment.mass * (squared - along * along);
      }
    return total / 2;
  };
}
