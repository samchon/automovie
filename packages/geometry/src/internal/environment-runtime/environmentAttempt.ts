import type {
  AutoMovieEnvironmentFindingKind, IAutoMovieCompilerRegistry, IAutoMovieResult,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { EnvironmentFault } from "./EnvironmentFault";

export function environmentAttempt<Value>(
  producer: string, operation: () => Value, segments: readonly (string | number)[] = [],
): IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>, null> {
  try {
    return { success: true, value: operation() };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    const path = error instanceof EnvironmentFault ? [...segments, ...error.segments] : segments;
    return { success: false, value: null, errors: [familyFinding(producer, "placement", path, null, error.message,
      "Supply a valid placement, layer and measurement in the selected environment.")] };
  }
}
