import { AutoMovieCompiler, type IAutoMovieCompilerStorage } from "@automovie/compiler";
import type { IAutoMovieCompilerMotion } from "@automovie/interface";

import { hashBytes } from "../file/hashBytes";
import type { IMotionArchive } from "./IMotionArchive";
import type { IMotionModule } from "./IMotionModule";
import { runMotionBundle } from "./runMotionBundle";

/** The host needs only these operations on the session for this entry. */
interface IMotionSession {
  readonly replace: AutoMovieCompiler["replace"];
  readonly archive: AutoMovieCompiler["archive"];
  readonly motion: { readonly query: Pick<IAutoMovieCompilerMotion["query"], "record"> };
}

/** Keep private query bytes on the server. Publish only detached schedules. */
export async function loadMotionArchive(
  compiler: { open(entry: string): IMotionSession },
  storage: IAutoMovieCompilerStorage,
  entry: string,
  bundle: string,
  write: (line: string) => void = console.error,
): Promise<IMotionArchive> {
  const source: IMotionModule = await runMotionBundle(entry, bundle, write);
  const session: IMotionSession = compiler.open(entry);
  const submitted: ReturnType<AutoMovieCompiler["replace"]> =
    session.replace(source.declarations);
  for (const warning of submitted.warnings ?? []) write(JSON.stringify(warning));
  if (!submitted.success)
    throw new Error(JSON.stringify(submitted.errors), { cause: submitted.errors });
  const adopted: Awaited<ReturnType<AutoMovieCompiler["archive"]>> =
    await session.archive({ target: "performance", id: source.performance }, storage);
  for (const warning of adopted.warnings ?? []) write(JSON.stringify(warning));
  if (!adopted.success)
    throw new Error(JSON.stringify(adopted.errors), { cause: adopted.errors });
  const recording: ReturnType<IAutoMovieCompilerMotion["query"]["record"]> =
    session.motion.query.record(source.performance, source.rates);
  for (const warning of recording.warnings ?? []) write(JSON.stringify(warning));
  if (!recording.success)
    throw new Error(JSON.stringify(recording.errors), { cause: recording.errors });
  const payload: Buffer = Buffer.from(
    AutoMovieCompiler.encode(recording.value.decoded),
  );
  return {
    key: hashBytes(payload),
    cache: adopted.value.type === "restored" ? "hit" : "miss",
    bytes: payload,
  };
}
