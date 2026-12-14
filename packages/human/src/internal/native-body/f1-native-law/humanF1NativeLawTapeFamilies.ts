import type {
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanF1NativeLawPrepare } from "./humanF1NativeLawPrepare";

/**
 * Generate only the actual trunk/breast definitions needed by the shared tape solve.
 */
export function humanF1NativeLawTapeFamilies(
  fields: IAutoMovieHumanF1NativeLaw.ITapeFields,
  original: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
): IAutoMovieHumanF1NativeLaw.ITapeFamilies {
  return humanF1NativeLawPrepare(original, originals).tapeFamilies(fields);
}
