import type { Esbuild } from "./Esbuild";

/** What one esbuild build is asked for. */
export type EsbuildOptions = NonNullable<Parameters<Esbuild["build"]>[0]>;
