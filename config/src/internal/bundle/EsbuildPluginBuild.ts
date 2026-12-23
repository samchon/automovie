import type { EsbuildPlugin } from "./EsbuildPlugin";

/** The build an esbuild plugin sets its callbacks on. */
export type EsbuildPluginBuild = Parameters<EsbuildPlugin["setup"]>[0];
