import type { AutoMovieCompiler, IAutoMovieCompilerStorage } from "@automovie/compiler";
import type { IAutoMovieCompilerMotion } from "@automovie/interface";

import { hashBytes } from "../file/hashBytes";
import type { IMotionArchive } from "./IMotionArchive";
import type { IMotionModule } from "./IMotionModule";
import { runMotionBundle } from "./runMotionBundle";

/** Keep private query bytes on the server. Publish only detached schedules. */
export async function loadMotionArchive(
  compiler: AutoMovieCompiler,
  storage: IAutoMovieCompilerStorage,
  entry: string,
  bundle: string,
): Promise<IMotionArchive> {
  const source: IMotionModule = await runMotionBundle(entry, bundle, console.error);
  const session: AutoMovieCompiler = compiler.open(entry);
  const submitted: ReturnType<AutoMovieCompiler["replace"]> =
    session.replace(source.declarations);
  if (!submitted.success)
    throw new Error(JSON.stringify(submitted.errors), { cause: submitted.errors });
  for (const warning of submitted.warnings ?? []) console.error(JSON.stringify(warning));
  const adopted: Awaited<ReturnType<AutoMovieCompiler["archive"]>> =
    await session.archive({ target: "performance", id: source.performance }, storage);
  if (!adopted.success)
    throw new Error(JSON.stringify(adopted.errors), { cause: adopted.errors });
  for (const warning of adopted.warnings ?? []) console.error(JSON.stringify(warning));
  const recording: ReturnType<IAutoMovieCompilerMotion["record"]> =
    session.motion.record(source.performance, source.rates);
  if (!recording.success)
    throw new Error(JSON.stringify(recording.errors), { cause: recording.errors });
  for (const warning of recording.warnings ?? []) console.error(JSON.stringify(warning));
  const payload: Buffer = Buffer.from(JSON.stringify(recording.value.decoded));
  return {
    key: hashBytes(payload),
    cache: adopted.value.type === "restored" ? "hit" : "miss",
    bytes: payload,
  };
}
