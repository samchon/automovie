import type { IAutoMovieTransform } from "@automovie/interface";

import { sameInputsVector as vector } from "./sameInputsVector";
import { sameInputsQuaternion as quaternion } from "./sameInputsQuaternion";

export function sameInputsTransform(p: IAutoMovieTransform, q: IAutoMovieTransform): boolean {
  return (
    vector(p.translation, q.translation) && quaternion(p.rotation, q.rotation) && vector(p.scale, q.scale)
  );
}
