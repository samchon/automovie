import type {
  IAutoMovieCompilerFinding,
  IAutoMovieErrorFeasible,
} from "@automovie/interface";

/**
 * One line for each thing that is not as declared, with the values it accepts.
 *
 * A staging with findings is still compiled, and its motion can be watched beside
 * them. Read both, change the declaration and compile again. Never let code pick
 * a value from the range: the range says what is possible, and the scene says
 * what is right.
 *
 * @example
 *   using compiler = new AutoMovieCompiler();
 *   compiler.replace(declarations);
 *   const compiled = compiler.staging.compile({ staging });
 *   if (!compiled.success)
 *     console.log(findingReport(compiled.errors).join("\n"));
 *
 * @param errors The findings of a compilation.
 * @todo The compiler gives a finding as fields and has no function that writes
 *   it as text. Once it has one, that function replaces this file.
 */
export function findingReport(
  errors: readonly IAutoMovieCompilerFinding[],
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
    if (error.feasible) lines.push(`accepts ${describe(error.feasible)}`);
    return lines.join("\n  ");
  });
}

/** Every kind of accepted value. A kind added later fails the type check. */
function describe(feasible: IAutoMovieErrorFeasible): string {
  switch (feasible.kind) {
    case "range": {
      const { minimum, maximum, open, unit, whole } = feasible;
      const from: string =
        minimum === null
          ? "any"
          : `${open === "minimum" || open === "both" ? "above " : ""}${minimum}`;
      const to: string =
        maximum === null
          ? "any"
          : `${open === "maximum" || open === "both" ? "below " : ""}${maximum}`;
      return `${from} to ${to}${unit === "" ? "" : ` ${unit}`}${whole ? ", whole numbers only" : ""}`;
    }
    case "alternatives":
      return feasible.values.length === 0
        ? "no other value"
        : feasible.values.join(", ");
    default:
      return feasible satisfies never;
  }
}
