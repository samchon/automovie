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
import { hashText } from "../file/hashText";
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
 * The page file is named by the digest of the motion, of its report and of the program, so an
 * edit that leaves them as they are writes no motion again.
 *
 * @param props.program Identity of the compiler and the machine that compile.
 * @param props.held The page files that are still served, by their keys.
 */
export async function loadStagingArchive(props: {
  readonly session: Pick<IMotionSession, "replace" | "staging">;
  readonly program: string;
  readonly storage: IAutoMovieCompilerStorage;
  readonly source: IMotionModule.IStaging;
  readonly held: ReadonlyMap<string, IMotionArchive> | undefined;
  readonly write: (line: string) => void;
}): Promise<IMotionArchive> {
  const { session, program, storage, source: { declarations, staging }, held, write } = props;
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
  const { motion, report } = compilation;
  reportStagingFindings(report, write);
  const { state }: IAutoMovieStagingAudit = AutoMovieCompiler.audit([
    { ...kept, value: compilation },
  ]);
  if (state !== "passed") write(`staging ${report.staging} ${state}`);
  const key: string = hashText(
    JSON.stringify([
      motion.digest,
      hashBytes(AutoMovieCompiler.encode(report)),
      program,
    ]),
  );
  const cache: IMotionArchive["cache"] = type === "restored" ? "hit" : "miss";
  const served: IMotionArchive | undefined = held?.get(key);
  if (served !== undefined) return { ...served, cache };
  const stored: ReturnType<typeof AutoMovieCompilerMotionStoring.store> =
    AutoMovieCompilerMotionStoring.store({ compilation, identity: program });
  for (const warning of stored.warnings ?? []) write(JSON.stringify(warning));
  if (!stored.success)
    throw new Error(JSON.stringify(stored.errors), { cause: stored.errors });
  const { buffer, byteOffset, byteLength }: Uint8Array = stored.value;
  return {
    key,
    cache,
    bytes: Buffer.from(buffer, byteOffset, byteLength),
    identity: program,
  };
}
