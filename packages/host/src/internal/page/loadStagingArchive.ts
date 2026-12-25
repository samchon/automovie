import {
  AutoMovieCompiler,
  AutoMovieCompilerMotionStoring,
  type IAutoMovieCompilerStorage,
} from "@automovie/compiler";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerStaging,
  IAutoMovieStagingAudit,
} from "@automovie/interface";

import { reportStagingFindings } from "../doctor/reportStagingFindings";
import { hashBytes } from "../file/hashBytes";
import type { IMotionArchive } from "./IMotionArchive";
import type { IMotionModule } from "./IMotionModule";
import type { IMotionSession } from "./IMotionSession";
import { submitMotionDeclarations } from "./submitMotionDeclarations";

/**
 * Compile a staging, or take what an earlier process stored of it, and print its
 * report. The session tests every stored input by its content.
 *
 * A motion that is not all as declared is played like any other. Everything that
 * differs is printed, and last what the compiler's audit judges of the whole.
 *
 * @param program Identity of the compiler and the machine that compile.
 */
export async function loadStagingArchive(
  session: Pick<IMotionSession, "replace" | "staging">,
  program: string,
  storage: IAutoMovieCompilerStorage,
  { declarations, staging }: IMotionModule.IStaging,
  write: (line: string) => void,
): Promise<IMotionArchive> {
  submitMotionDeclarations(session, declarations, write);
  const kept: Awaited<ReturnType<IAutoMovieCompilerStaging["keep"]>> =
    await session.staging.keep({ staging }, storage);
  for (const warning of kept.warnings ?? []) write(JSON.stringify(warning));
  const { value }: Pick<typeof kept, "value"> = kept;
  const errors: readonly IAutoMovieCompilerFinding[] = kept.success
    ? []
    : kept.errors;
  if (value === null)
    throw new Error(JSON.stringify(errors), { cause: errors });
  for (const error of errors) write(JSON.stringify(error));
  const { compilation, type }: IAutoMovieCompilerStaging.IKept = value;
  reportStagingFindings(compilation.report, write);
  const { state }: IAutoMovieStagingAudit = AutoMovieCompiler.audit([
    { ...kept, value: compilation },
  ]);
  if (state !== "passed") write(`staging ${compilation.report.staging} ${state}`);
  const stored: ReturnType<typeof AutoMovieCompilerMotionStoring.store> =
    AutoMovieCompilerMotionStoring.store({ compilation, identity: program });
  if (!stored.success)
    throw new Error(JSON.stringify(stored.errors), { cause: stored.errors });
  return {
    key: hashBytes(stored.value),
    cache: type === "restored" ? "hit" : "miss",
    bytes: Buffer.from(stored.value),
    identity: program,
  };
}
