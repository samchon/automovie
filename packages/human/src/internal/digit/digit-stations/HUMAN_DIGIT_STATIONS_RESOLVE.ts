/**
 * Stations per half width inside a relief window: a C2 window read by the
 * loft's cubic spline through samples a quarter of its half width apart
 * keeps its height to about one percent; one or two samples across a
 * window narrower than the base step turn its bump into a step.
 */
export const HUMAN_DIGIT_STATIONS_RESOLVE: number = 4;
