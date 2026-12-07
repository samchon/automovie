import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { inverse, multiply } from "../rotation/quaternion";

export function swingPhysicalStanceJointTarget(
  q: IAutoMovieQuaternion,
  axis: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const along: number = q.x * axis.x + q.y * axis.y + q.z * axis.z;
  const size: number = Math.hypot(along, q.w);
  if (size <= 1e-12) return q;
  const twist: IAutoMovieQuaternion = {
    x: (axis.x * along) / size,
    y: (axis.y * along) / size,
    z: (axis.z * along) / size,
    w: q.w / size,
  };
  return multiply(
    q,
    inverse(twist),
  );
}
