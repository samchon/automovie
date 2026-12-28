import type {
  IAutoMovieCompilerRequest,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import { readProductRig } from "./readProductRig";

/** Hand on the rig that the generator of a figure makes. A skin has the rig of its wearer. */
export function readFigureRig(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"human" | "skin">,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  return readProductRig(request, key);
}
