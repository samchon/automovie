import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerFinding } from "@automovie/interface";

import type { IMotionModule } from "./IMotionModule";
import type { IMotionSession } from "./IMotionSession";

/**
 * Give the declarations of a module to its session and print its findings.
 *
 * The session keeps the sound declarations beside a wrong one, so the work goes on with
 * those. An error is printed at every start: a staging submits its declarations each time,
 * and a stored value keeps the lines of its preparation.
 */
export function submitMotionDeclarations(
  session: Pick<IMotionSession, "replace">,
  declarations: IMotionModule.IStaging["declarations"],
  write: (line: string) => void,
): void {
  const submitted: ReturnType<AutoMovieCompiler["replace"]> = session.replace(
    declarations,
  );
  const errors: readonly IAutoMovieCompilerFinding[] = submitted.success
    ? []
    : submitted.errors;
  for (const finding of [...errors, ...(submitted.warnings ?? [])])
    write(JSON.stringify(finding));
}
