import type { Esbuild } from "./Esbuild";

/** One error that a failed build reports. */
export type EsbuildMessage = Awaited<ReturnType<Esbuild["build"]>>["errors"][number];
