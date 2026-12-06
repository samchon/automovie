import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { sameInputsVector as vector } from "./sameInputsVector";
import { sameInputsQuaternion as quaternion } from "./sameInputsQuaternion";

export function sameInputsRigid(p: IAutoMovieRigidTransform, q: IAutoMovieRigidTransform): boolean {
  return (
    vector(p.position, q.position) && quaternion(p.rotation, q.rotation)
  );
}
