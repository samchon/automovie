import { FLUID_MAX_FLOWS } from "../internal/fluid-limits/FLUID_MAX_FLOWS";

/**
 * ValidateFluidDomain admits at most this many sources and separately this many
 * drains per domain. The fixed population limit bounds each replay step's flow
 * walk, not flow-rate magnitude or accumulated volume.
 */
export const AutoMovieEngineFluidMaxFlows: 256 = FLUID_MAX_FLOWS;
