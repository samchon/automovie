import type { IAutoMovieMotionError } from "@automovie/interface";

/** Group dependent refusals after their first dropped action in each preparation. */
export function reportMotionFindings(
  errors: readonly IAutoMovieMotionError[],
  write: (line: string) => void,
): boolean {
  const findings: Map<string, IAutoMovieMotionError[]> = new Map();
  let success: boolean = true;
  for (const error of errors) {
    const root: IAutoMovieMotionError.IDroppedAction = error.causedBy ?? error;
    const key: string = JSON.stringify([
      root.performer,
      root.act,
      root.instance,
    ]);
    const group: IAutoMovieMotionError[] | undefined = findings.get(key);
    if (group === undefined) findings.set(key, [error]);
    else group.push(error);
    if (error.severity === "error") success = false;
  }
  for (const [key, group] of findings) {
    write(`motion ${key}`);
    for (const error of group.sort((
      a: IAutoMovieMotionError,
      b: IAutoMovieMotionError,
    ): number =>
      Number(a.causedBy !== undefined) - Number(b.causedBy !== undefined))) {
      write(
        `  ${error.causedBy === undefined ? "root" : "cascade"} ${error.severity} ${error.performer} ${error.act} #${error.instance} ${error.path} ${error.reason} ${error.fix}`,
      );
    }
  }
  return success;
}
