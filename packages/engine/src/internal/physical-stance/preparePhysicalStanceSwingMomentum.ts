import type {
  IAutoMoviePhysicalProfile,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { add, cross, scale, subtract } from "../vectors/vector3";

export function preparePhysicalStanceSwingMomentum(
  profile: Pick<IAutoMoviePhysicalProfile, "segments">,
): (
  segments: readonly AutoMovieEngineXpbdBody[],
  center: IAutoMovieVector3,
) => IAutoMovieVector3 {
  return (
    segments: readonly AutoMovieEngineXpbdBody[],
    center: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    let total: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const [index, segment] of profile.segments.entries()) {
      const rigid: AutoMovieEngineXpbdBody | undefined = segments[index];
      if (!rigid) continue;
      const axes: IAutoMovieQuaternion = multiply(
        rigid.rotation(),
        segment.inertiaRotation,
      );
      const spin: IAutoMovieVector3 = rigid.angvel();
      const local: IAutoMovieVector3 = rotateVector(
        inverse(axes),
        spin,
      );
      const own: IAutoMovieVector3 = rotateVector(
        axes,
        {
          x: segment.inertia.x * local.x,
          y: segment.inertia.y * local.y,
          z: segment.inertia.z * local.z,
        },
      );
      const at: IAutoMovieVector3 = rigid.worldCom();
      const orbit: IAutoMovieVector3 = scale(
        cross(
          subtract(at, center),
          rigid.linvel(),
        ),
        segment.mass,
      );
      total = add(
      total,
      add(own, orbit),
    );
    }
    return total;
  };
}
