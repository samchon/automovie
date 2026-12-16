import type { IAutoMovieHumanBodySources } from "@automovie/interface";

import type { IHumanBodyDefinition } from "../body-anatomy/IHumanBodyDefinition";

/** Derive the three construction inputs from one person's resolved definition. */
export type IHumanBodySourceFactory = (
  definition: IHumanBodyDefinition,
) => Omit<IAutoMovieHumanBodySources.IInput, "params">;
