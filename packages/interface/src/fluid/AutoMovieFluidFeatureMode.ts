/**
 * How a bound fluid feature is evaluated over shot time.
 *
 * `lowerFluidFeature` reads authored step zero for `static` and the snapped shot
 * time of `sampleFluidDomain` for `simulated`: floor(max(time, 0) /
 * fixedStepDuration + 1e-9), with a step-fraction boundary allowance. A static
 * feature can intentionally differ from a solved one. How the fluid moves is the
 * domain's own flow, which a surface material may advect detail along.
 *
 * The film host lowers and draws a declared feature at every placement of its
 * shot (`IAutoMovieRenderFilmProduction.shotEffects`).
 * Compiled-shot metrics budget bound domains the same way in every mode.
 */
export type AutoMovieFluidFeatureMode = "static" | "simulated";
