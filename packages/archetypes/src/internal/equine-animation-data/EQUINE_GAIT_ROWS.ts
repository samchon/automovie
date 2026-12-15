import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { AutoMovieArchetypeEquineGait } from "../../animals/equine/AutoMovieArchetypeEquineGait";

/**
 * The measured rows by gait, in order of speed (Robilliard et al. 2007,
 * Tables 2 and 3; the canter and gallop rows are the left and right lead rows
 * the paper could be read at).
 */
export const EQUINE_GAIT_ROWS: Readonly<
  Record<AutoMovieArchetypeEquineGait.Gait, readonly IAutoMovieGaitTable.IRow[]>
> = {
  walk: [
    { speed: 1.0, stride: 1.121, deviation: 0.12, stance: 0.733 },
    { speed: 1.5, stride: 0.904, deviation: 0.079, stance: 0.54 },
    { speed: 2.0, stride: 0.887, deviation: 0.077, stance: 0.526 },
    { speed: 2.5, stride: 0.714, deviation: 0.113, stance: 0.384 },
    { speed: 3.0, stride: 0.654, deviation: 0.106, stance: 0.307 },
  ],
  trot: [
    { speed: 2.0, stride: 0.649, deviation: 0.046, stance: 0.302 },
    { speed: 2.5, stride: 0.651, deviation: 0.043, stance: 0.328 },
    { speed: 3.0, stride: 0.637, deviation: 0.057, stance: 0.327 },
    { speed: 3.5, stride: 0.6, deviation: 0.039, stance: 0.259 },
    { speed: 4.0, stride: 0.569, deviation: 0.036, stance: 0.223 },
    { speed: 4.5, stride: 0.542, deviation: 0.036, stance: 0.206 },
    { speed: 5.0, stride: 0.511, deviation: 0.036, stance: 0.2 },
    { speed: 5.5, stride: 0.516, deviation: 0.039, stance: 0.18 },
    { speed: 6.0, stride: 0.5, deviation: 0.028, stance: 0.173 },
    { speed: 6.5, stride: 0.482, deviation: 0.013, stance: 0.158 },
  ],
  canter: [
    { speed: 4.0, stride: 0.454, deviation: 0, stance: 0.167 },
    { speed: 5.0, stride: 0.496, deviation: 0.024, stance: 0.172 },
    { speed: 8.0, stride: 0.431, deviation: 0.008, stance: 0.132 },
    { speed: 8.5, stride: 0.417, deviation: 0.021, stance: 0.127 },
  ],
  gallop: [
    { speed: 5.0, stride: 0.472, deviation: 0.021, stance: 0.176 },
    { speed: 8.0, stride: 0.393, deviation: 0.012, stance: 0.136 },
  ],
};
