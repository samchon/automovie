/**
 * The log of the FFmpeg run that a failure came from, or undefined. It looks
 * through causes, aggregated errors and the values of findings.
 */
export function findFfmpegLog(failure: unknown): string | undefined {
  const seen: Set<unknown> = new Set([failure]);
  for (const current of seen) {
    if (typeof current !== "object" || current === null) continue;
    if (Array.isArray(current)) {
      for (const member of current as unknown[]) seen.add(member);
      continue;
    }
    const { log, cause, errors, value }: IFailureParts = current as IFailureParts;
    if (current instanceof Error && typeof log === "string") return log;
    for (const next of [cause, errors, value]) seen.add(next);
  }
  return undefined;
}

interface IFailureParts {
  log?: unknown;
  cause?: unknown;
  errors?: unknown;
  value?: unknown;
}
