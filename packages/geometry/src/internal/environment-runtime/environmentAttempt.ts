import type {
  AutoMovieEnvironmentFindingKind, IAutoMovieCompilerRegistry, IAutoMovieResult,
} from "@automovie/interface";

import { environmentFaults } from "./environmentFaults";
import { environmentFinding } from "./environmentFinding";

export function environmentAttempt<Value>(
  producer: string, operation: () => Value, segments: readonly (string | number)[] = [],
): IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>, null> {
  try {
    return { success: true, value: operation() };
  } catch (error) {
    return { success: false, value: null,
      errors: environmentFaults(error, []).map((fault) => environmentFinding(producer, fault, segments)) };
  }
}
