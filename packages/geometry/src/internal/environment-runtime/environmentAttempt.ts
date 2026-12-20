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
    const failures: Error[] = error instanceof AggregateError ? error.errors : [error];
    return { success: false, value: null, errors: failures.map((failure) => {
      const path = failure instanceof EnvironmentFault ? [...segments, ...failure.segments] : segments;
      const fault = failure instanceof EnvironmentFault ? failure : undefined;
      return { ...familyFinding(producer, "placement" as const, path, fault?.measured ?? null, failure.message,
        fault?.fix ?? "Supply a valid placement, layer and measurement in the selected environment."),
        ...(failure instanceof EnvironmentFault && failure.feasible ? { feasible: failure.feasible } : {}) };
    }) };
  }
}
