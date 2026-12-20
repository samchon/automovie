// Own only the index during this call. The first read already owns its
// buffers, and later occurrences must not alias that result or its findings.
export function readBatch<Result extends object>(
  seconds: readonly number[],
  read: (second: number) => Result,
): readonly Result[] {
  if (seconds.length < 2) return seconds.map(read);
  const seen: Map<number | "-0", Result> = new Map();
  return seconds.map((second: number): Result => {
    const key: number | "-0" = Object.is(second, -0) ? "-0" : second;
    const previous: Result | undefined = seen.get(key);
    if (previous) return structuredClone(previous);
    const result: Result = read(second);
    seen.set(key, result);
    return result;
  });
}
