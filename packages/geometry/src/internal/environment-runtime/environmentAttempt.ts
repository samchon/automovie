import type {
  AutoMovieEnvironmentFindingKind, IAutoMovieCompilerRegistry, IAutoMovieResult,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";

export function environmentAttempt<Value>(
  producer: string, operation: () => Value, segments: readonly (string | number)[] = [],
): IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>, null> {
  try {
    return { success: true, value: operation() };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { success: false, value: null, errors: [familyFinding(producer, "placement", segments, null, error.message,
      "Supply a valid placement, layer and measurement in the selected environment.")] };
  }
}
