import { SOFT_MAX_PARTICLES } from "../internal/soft-body-limits/SOFT_MAX_PARTICLES";

/** Particles one panel may hold, so a lattice cannot silently cost a gigabyte. */
export const AutoMovieEngineSoftMaxParticles: number = SOFT_MAX_PARTICLES;
