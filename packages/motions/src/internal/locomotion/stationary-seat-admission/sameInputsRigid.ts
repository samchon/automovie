import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { sameInputsQuaternion as quaternion } from "./sameInputsQuaternion";
import { sameInputsVector as vector } from "./sameInputsVector";

export function sameInputsRigid(
  p: IAutoMovieRigidTransform,
  q: IAutoMovieRigidTransform,
): boolean {
  return (
    vector(p.position, q.position) && quaternion(p.rotation, q.rotation)
  );
}
