import { EnvironmentFault } from "./EnvironmentFault";

/** List what was thrown, each at its own place, or at the given one where it names none. */
export function environmentFaults(
  error: unknown,
  segments: readonly (string | number)[],
): EnvironmentFault[] {
  const out: EnvironmentFault[] = [];
  const stack: unknown[] = [error];
  while (stack.length) {
    const current: unknown = stack.pop();
    if (current instanceof AggregateError) {
      const { errors } = current;
      for (let i: number = errors.length - 1; i >= 0; --i)
        stack.push(errors[i]);
    } else if (current instanceof EnvironmentFault) {
      out.push(
        current.segments.length || !segments.length
          ? current
          : new EnvironmentFault(
              segments,
              current.message,
              current.feasible,
              current.fix,
              current.measured,
              current.origin,
              current.told,
            ),
      );
    } else if (current instanceof Error) {
      out.push(new EnvironmentFault(segments, current.message));
    } else {
      throw current;
    }
  }
  return out;
}
