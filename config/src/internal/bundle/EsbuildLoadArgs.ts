import type { EsbuildOnLoad } from "./EsbuildOnLoad";

/** The source a plugin is asked to load. */
export type EsbuildLoadArgs = Parameters<EsbuildOnLoad>[0];
