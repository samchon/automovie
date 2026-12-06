/**
 * Every authored path has at least one nonblank segment and no implicit
 * trimming.
 */
export function requireEnvironmentPath(value: string, path: string): void {
  if (
    value
      .split("/")
      .some(
        (segment: string): boolean =>
          !segment.length || segment.trim() !== segment,
      )
  )
    throw new Error(`${path}: invalid environment path "${value}"`);
}
