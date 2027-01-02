import type {
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ISubtreePart } from "../model-compiler/ISubtreePart";

/** Copy one materialized child row once with its placed identity and solids. */
export function copyChildPartRow(
  part: ISubtreePart,
  id: string,
  link: string,
  frameInLink: IAutoMovieTransform,
  material: string | null,
  solids: readonly IAutoMoviePhysicalShape[],
): ISubtreePart {
  return { ...part, id, link, frameInLink, material, solids };
}
