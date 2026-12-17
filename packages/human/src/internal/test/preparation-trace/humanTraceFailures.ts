/**
 * Preserve ordered primary and cleanup failures. An aggregate can point to
 * itself or repeat an earlier aggregate. Use identity tracking so even a
 * maliciously deep chain cannot overflow the stack or expand forever.
 */
export function humanTraceFailures(error: unknown): unknown[] {
  const pending: unknown[] = [error];
  const seen: Set<AggregateError> = new Set();
  const failures: unknown[] = [];
  while (pending.length > 0) {
    const value: unknown = pending.pop();
    if (
      value instanceof AggregateError &&
      Array.isArray(value.errors) &&
      value.errors.length > 0 &&
      !seen.has(value)
    ) {
      seen.add(value);
      for (let i: number = value.errors.length - 1; i >= 0; --i)
        pending.push(value.errors[i]);
    } else failures.push(value);
  }
  return failures;
}
