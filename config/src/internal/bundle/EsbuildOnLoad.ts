import type { EsbuildPluginBuild } from "./EsbuildPluginBuild";

/** A plugin's answer to a source. */
export type EsbuildOnLoad = Parameters<EsbuildPluginBuild["onLoad"]>[1];
