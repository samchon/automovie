import type {
  IAutoMovieCompilerRequest,
  IAutoMovieDeclaration,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IGroundPlacement } from "./IGroundPlacement";
import type { IMadeRig } from "./IMadeRig";

/** Makes the rig of a declaration of one type from the products of its family. */
export type IRigReader<
  Target extends IAutoMovieDeclaration["type"] = IAutoMovieDeclaration["type"],
> = (
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<Target>,
) => IAutoMovieStagingResult<IMadeRig, IMadeRig | null> & {
  readonly placements?: readonly IGroundPlacement[];
};
