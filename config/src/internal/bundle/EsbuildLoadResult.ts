import type { EsbuildOnLoad } from "./EsbuildOnLoad";

/** The text a plugin gives for a source. */
export type EsbuildLoadResult = Exclude<Awaited<ReturnType<EsbuildOnLoad>>, null | undefined>;
