import type { EsbuildPluginBuild } from "./EsbuildPluginBuild";

/** A plugin's answer to an import. */
export type EsbuildOnResolve = Parameters<EsbuildPluginBuild["onResolve"]>[1];
