import type { IAutoMovieCompilerRegistry, IAutoMovieModelReader, IAutoMovieResult } from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";

export function modelAttempt<Value>(producer: string, read: () => Value): IAutoMovieResult<
  Value, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null
> {
  try {
    return { success: true, value: read() };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { success: false, value: null, errors: [familyFinding(producer, "range", [], null,
      error.message, "Correct the referenced model inputs or request a supported measurement.")] };
  }
}
