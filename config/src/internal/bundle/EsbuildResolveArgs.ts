import type { EsbuildOnResolve } from "./EsbuildOnResolve";

/** The import a plugin is asked to resolve. */
export type EsbuildResolveArgs = Parameters<EsbuildOnResolve>[0];
