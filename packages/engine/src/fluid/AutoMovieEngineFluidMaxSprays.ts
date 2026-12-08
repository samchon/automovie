import { FLUID_MAX_SPRAYS } from "../internal/fluid-limits/FLUID_MAX_SPRAYS";

/**
 * Per-domain emitter-count ceiling enforced by validateFluidDomain. Together
 * with per-emitter particle caps it bounds one admitted sample's output
 * population; no cross-frame history is retained here.
 */
export const AutoMovieEngineFluidMaxSprays: 32 = FLUID_MAX_SPRAYS;
