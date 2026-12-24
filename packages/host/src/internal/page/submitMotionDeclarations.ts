import type { AutoMovieCompiler } from "@automovie/compiler";

import type { IMotionModule } from "./IMotionModule";
import type { IMotionSession } from "./IMotionSession";

/**
 * Give the declarations of a module to its session. Warnings are printed and a refusal is thrown.
 *
 * @todo The compiler keeps the sound declarations beside a wrong one now. This has to print
 *   the errors and go on, once a page archive states them with its content, because a stored
 *   archive would hide them at the next start.
 */
export function submitMotionDeclarations(
  session: Pick<IMotionSession, "replace">,
  declarations: IMotionModule.IStaging["declarations"],
  write: (line: string) => void,
): void {
  const submitted: ReturnType<AutoMovieCompiler["replace"]> = session.replace(
    declarations,
  );
  for (const warning of submitted.warnings ??
    [])
    write(JSON.stringify(warning));
  if (!submitted.success)
    throw new Error(JSON.stringify(submitted.errors), { cause: submitted.errors });
}
