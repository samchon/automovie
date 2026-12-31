/**
 * How a bound fluid feature is evaluated over shot time.
 *
 * `lowerFluidFeature` reads authored step zero for `static` and the snapped shot
 * time of `sampleFluidDomain` for `simulated`: the last step of
 * `fixedStepDuration` that has begun by that time, where a time that equals a
 * step apart from binary64 rounding is that step. A static feature can
 * intentionally differ from a solved one. How the fluid moves is the domain's
 * own flow, which a surface material may advect detail along.
 *
 * The film host lowers and draws a declared feature at every placement of its
 * shot (`IAutoMovieRenderFilmProduction.shotEffects`).
 * Compiled-shot metrics budget bound domains the same way in every mode.
 */
export type AutoMovieFluidFeatureMode = "static" | "simulated";
