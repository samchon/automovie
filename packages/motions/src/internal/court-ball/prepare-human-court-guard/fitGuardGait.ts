import { compileGaitFit } from "../../motion-compiler/composition/compileGaitFit";

/** The defensive footwork is fitted once. The guard window then holds its settled stance to the requested end. */
export const fitGuardGait: ReturnType<typeof compileGaitFit> = compileGaitFit();
