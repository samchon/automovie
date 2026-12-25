import { EnvironmentFault } from "./EnvironmentFault";

/** List what was thrown, each at its own place, or at the given one where it names none. */
export function environmentFaults(
  error: unknown,
  segments: readonly (string | number)[],
): EnvironmentFault[] {
  if (error instanceof AggregateError)
    return error.errors.flatMap((
    each: unknown,
  ) => environmentFaults(each, segments));
  if (error instanceof EnvironmentFault) return [error.segments.length || !segments.length ? error
    : new EnvironmentFault(segments, error.message, error.feasible, error.fix, error.measured, error.origin, error.told)];
  if (error instanceof Error)
    return [new EnvironmentFault(segments, error.message)];
  throw error;
}
