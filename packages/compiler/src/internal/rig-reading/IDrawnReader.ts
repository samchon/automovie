import type {
  IAutoMovieCompilerRequest,
  IAutoMovieDeclaration,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";

/** Read how far each link of a declaration is drawn outside its solids, by link id. */
export type IDrawnReader<
  Target extends IAutoMovieDeclaration["type"] = IAutoMovieDeclaration["type"],
> = (
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<Target>,
  rig: IMadeRig,
) => IAutoMovieStagingResult<Readonly<Record<string, number>>, Readonly<Record<string, number>>>;
