import { FLUID_MAX_SPRAY_PARTICLES } from "../internal/fluid-limits/FLUID_MAX_SPRAY_PARTICLES";

/**
 * ValidateFluidDomain's upper bound for one emitter's maxParticles.
 * sampleFluidSpray applies that authored cap after LOD thinning, keeping newest
 * survivors without storing a particle simulation history.
 */
export const AutoMovieEngineFluidMaxSprayParticles: 4_096 = FLUID_MAX_SPRAY_PARTICLES;
