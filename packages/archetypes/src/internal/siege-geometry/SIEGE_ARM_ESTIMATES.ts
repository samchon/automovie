/**
 * Unsourced authored sizes, metres: the sections of the posts and the base
 * beam, the counterweight's box, the release control and the windlass's height.
 *
 * `arm` is each kind's arm radius, from its short end to the axle (`butt`) and
 * at the end of its long arm (`tip`); `shaft` is the axle's and the
 * counterweight pin's radius.
 */
export const SIEGE_ARM_ESTIMATES = {
  post: 0.25,
  beam: 0.3,
  box: 1,
  pin: { aperture: 0.1, length: 0.3, pull: 0.3 },
  winch: 0.6,
  arm: { trebuchet: { butt: 0.15, tip: 0.04 }, mangonel: { butt: 0.15, tip: 0.15 } },
  shaft: { trebuchet: 0.05, mangonel: 0.125 },
} as const;
