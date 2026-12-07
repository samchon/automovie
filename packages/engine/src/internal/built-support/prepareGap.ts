import type { IAutoMoviePropSupportFace } from "@automovie/interface";

import type { ReadSupportGap } from "./ReadSupportGap";

/* Keep invalid face errors at the original candidate read. */
export function prepareGap(
  prepare: (face: IAutoMoviePropSupportFace) => ReadSupportGap,
  face: IAutoMoviePropSupportFace,
): ReadSupportGap {
  try {
    return prepare(face);
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
