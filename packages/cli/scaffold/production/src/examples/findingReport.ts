import type { IAutoMovieCompilerMotion } from "@automovie/interface";

/**
 * One line for each thing the compiler refused, with the values it accepts.
 *
 * Read it, change the declaration and compile again. Never let code pick a
 * value from the range: the range says what is possible, and the scene says
 * what is right.
 *
 * @example
 *   using compiler = new AutoMovieCompiler();
 *   const prepared = compiler.motion.author.prepare(performance);
 *   if (!prepared.success)
 *     throw new Error(findingReport(prepared.errors).join("\n"));
 *
 * @param errors The findings of a refused performance.
 */
export function findingReport(
  errors: readonly IAutoMovieCompilerMotion.IFinding[],
): string[] {
  return errors.map((error): string => {
    const place: string = error.sources
      .map(({ file, line }): string => `${file}:${line}`)
      .join(" < ");
    const lines: string[] = [
      `${place} ${error.segments.join(".")}: ${error.reason}`,
      `expected ${error.expected}, received ${JSON.stringify(error.value)}`,
      error.fix,
    ];
    const feasible = "feasible" in error ? error.feasible : null;
    if (feasible?.kind === "range")
      lines.push(
        `accepts ${feasible.minimum ?? "any"} to ${feasible.maximum ?? "any"} ${feasible.unit}`,
      );
    if (feasible?.kind === "alternatives")
      lines.push(`accepts ${feasible.values.join(", ")}`);
    return lines.join("\n  ");
  });
}
