import type { IAutoMovieMotionError } from "@automovie/interface";

/**
 * Write the findings of a preparation under the statement each one names.
 *
 * The statements follow in the order in which they were first found, and so do the findings
 * of one statement.
 *
 * @param write Receives each line.
 * @returns Whether none of them is an error.
 */
export function reportMotionFindings(
  errors: readonly IAutoMovieMotionError[],
  write: (line: string) => void,
): boolean {
  const statements: Map<string, IAutoMovieMotionError[]> = new Map();
  for (const error of errors) {
    const found: IAutoMovieMotionError[] | undefined = statements.get(
      error.path,
    );
    if (found === undefined) statements.set(error.path, [error]);
    else found.push(error);
  }
  for (const [path, found] of statements) {
    write(`motion ${path}`);
    for (const { severity, kind, reason, fix } of found)
      write(`  ${severity} ${kind} ${reason} ${fix}`);
  }
  return errors.every(({ severity }) => severity !== "error");
}
