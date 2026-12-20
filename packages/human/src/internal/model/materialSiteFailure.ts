import type { IAutoMovieCompilerRegistry, IAutoMovieModelReader, IAutoMovieResult } from "@automovie/interface";

import { humanFinding } from "./humanFinding";

type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>;

export function materialSiteFailure(bone: string, error: unknown): Result<never> {
  return { success: false, value: null, errors: [humanFinding(
    "human.humanoidSite", "unsupported", ["observations"], "a measured T surface on " + bone,
    error instanceof Error ? error.message : "Unavailable material frame.",
  )] };
}
