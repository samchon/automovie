import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { matrix } from "./matrix";
import { toLocal } from "./toLocal";
import { multiply } from "./multiply";
import { transpose } from "./transpose";

export function relative(
  parent: IAutoMovieHumanSegmentFrame,
  child: IAutoMovieHumanSegmentFrame,
): IAutoMovieHumanSegmentFrame.IRelativeResult {
  return {
    offset: toLocal(parent, child.origin),
    rotation: multiply(transpose(matrix(parent)), matrix(child)),
  };
}
