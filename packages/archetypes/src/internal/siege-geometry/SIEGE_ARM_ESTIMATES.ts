/**
 * Unsourced authored sizes, metres: the sections of the posts and the base
 * beam, the counterweight's box, the release control and the windlass's height.
 *
 * `arm` is each kind's arm radius. The trebuchet's is the thickest whose cradle
 * still clears the ground with the 5.85 m arm cocked 32 degrees on its 3.15 m
 * axle; `shaft` is the axle's and the counterweight pin's radius.
 */
export const SIEGE_ARM_ESTIMATES = {
  post: 0.25,
  beam: 0.3,
  box: 1,
  pin: { aperture: 0.1, length: 0.3, pull: 0.3 },
  winch: 0.6,
  arm: { trebuchet: 0.022449, mangonel: 0.15 },
  shaft: { trebuchet: 0.022449, mangonel: 0.125 },
} as const;
