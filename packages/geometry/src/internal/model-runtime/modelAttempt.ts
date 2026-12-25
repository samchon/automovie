import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { ModelIssues } from "./ModelIssues";
import { modelResult } from "./modelResult";

/** Answer one question about a finished model, or tell why it has no answer. */
export function modelAttempt<Value>(producer: string, read: (issues: ModelIssues) => Value): IAutoMovieResult<
  Value, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null
> {
  const result = modelResult(producer, read);
  return result.success ? result : { ...result, value: null };
}
