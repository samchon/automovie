import type { IAutoMovieTransform } from "@automovie/interface";

import { sameInputsQuaternion as quaternion } from "./sameInputsQuaternion";
import { sameInputsVector as vector } from "./sameInputsVector";

export function sameInputsTransform(
  p: IAutoMovieTransform,
  q: IAutoMovieTransform,
): boolean {
  return (
    vector(p.translation, q.translation) &&
      quaternion(p.rotation, q.rotation) &&
      vector(p.scale, q.scale)
  );
}
