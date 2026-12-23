import type { EsbuildOnResolve } from "./EsbuildOnResolve";

/** Where a plugin says an import leads. */
export type EsbuildResolveResult = Exclude<Awaited<ReturnType<EsbuildOnResolve>>, null | undefined>;
