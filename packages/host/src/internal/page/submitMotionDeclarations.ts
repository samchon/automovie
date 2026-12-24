import type { AutoMovieCompiler } from "@automovie/compiler";

import type { IMotionModule } from "./IMotionModule";
import type { IMotionSession } from "./IMotionSession";

/** Give the declarations of a module to its session. Warnings are printed and a refusal is thrown. */
export function submitMotionDeclarations(
  session: Pick<IMotionSession, "replace">,
  declarations: IMotionModule.IStaging["declarations"],
  write: (line: string) => void,
): void {
  const submitted: ReturnType<AutoMovieCompiler["replace"]> = session.replace(declarations);
  for (const warning of submitted.warnings ?? []) write(JSON.stringify(warning));
  if (!submitted.success)
    throw new Error(JSON.stringify(submitted.errors), { cause: submitted.errors });
}
