import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";

/** Cast a ray from the frame origin to a surface hit, keeping stated shifts. */
export function declareProjectRay(
  type: IAutoMoviePartLeaf.IRay["type"],
  toward: IAutoMoviePartLeaf.IRay["toward"],
  options?: AutoMovieArchetypeLocalFrame.IRayOptions,
): IAutoMoviePartLeaf.IRay {
  return {
    type,
    toward,
    ...(options?.normalOffset !== undefined ? { normalOffset: options.normalOffset } : {}),
    ...(options?.offset !== undefined ? { offset: options.offset } : {}),
    ...(options?.normal !== undefined ? { normal: options.normal } : {}),
  };
}
