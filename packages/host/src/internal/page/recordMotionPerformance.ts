import type { IAutoMovieCompilerMotion } from "@automovie/interface";

import type { IMotionModule } from "./IMotionModule";
import type { IMotionSession } from "./IMotionSession";
import { submitMotionDeclarations } from "./submitMotionDeclarations";

/** Record a performance at the requested rates. Warnings are printed and a refusal is thrown. */
export function recordMotionPerformance(
  session: Pick<IMotionSession, "replace" | "motion">,
  { declarations, performance, rates }: IMotionModule.IPerformance,
  write: (line: string) => void,
): readonly IAutoMovieCompilerMotion.IDecoded[] {
  submitMotionDeclarations(session, declarations, write);
  const recording: ReturnType<IAutoMovieCompilerMotion["query"]["record"]> =
    session.motion.query.record(performance, rates);
  for (const warning of recording.warnings ??
    [])
    write(JSON.stringify(warning));
  if (!recording.success)
    throw new Error(JSON.stringify(recording.errors), { cause: recording.errors });
  return recording.value.decoded;
}
