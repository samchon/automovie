import type {
  AutoMovieEnvironmentFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

import type { EnvironmentFault } from "./EnvironmentFault";
import { environmentFaults } from "./environmentFaults";
import { environmentFinding } from "./environmentFinding";

/**
 * Answer one question. What the operation tells stands beside its value, and what it
 * throws leaves the question without one.
 */
export function environmentAttempt<Value>(
  producer: string, operation: (
    tell: (fault: EnvironmentFault) => void,
  ) => Value,
  segments: readonly (string | number)[] = [],
): IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>, Value | null> {
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieEnvironmentFindingKind>[] = [];
  const tell = (fault: EnvironmentFault): void => {
    errors.push(environmentFinding(producer, fault, segments));
  };
  let value: Value | null = null;
  try {
    value = operation(tell);
    if (!errors.length) return { success: true, value };
  } catch (error) {
    environmentFaults(error, []).forEach(tell);
  }
  return { success: false, value, errors };
}
