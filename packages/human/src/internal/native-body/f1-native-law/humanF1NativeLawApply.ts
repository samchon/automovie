import type { IAutoMovieViewPart } from "@automovie/interface";

import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";
import type { IAutoMovieHumanF1NativeLaw } from "../f1-contracts/IAutoMovieHumanF1NativeLaw";
import { humanF1NativeLawPrepare } from "./humanF1NativeLawPrepare";

/**
 * Generate all active native sources and coupled root controls from one resolved anatomy invocation.
 */
export function humanF1NativeLawApply(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
  original: IAutoMovieHumanF1.IAssembly,
  bone: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
): IAutoMovieHumanF1.IAssembly {
  return humanF1NativeLawPrepare(original, originals).apply(fields, bone);
}
