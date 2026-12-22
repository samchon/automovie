import type { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";

/**
 * One authored layout of each kind for display and tests. Authored values, not
 * measured from any product.
 */
export const TURNSTILE_REFERENCE: {
  readonly [Kind in AutoMovieArchetypeTurnstile.Kind]: AutoMovieArchetypeTurnstile.IReference<Kind>;
} = {
  tripod: {
    passageWidth: 0.6,
    cabinetWidth: 0.25,
    cabinetHeight: 1.0,
    cabinetLength: 1.0,
    readerWidth: 0.12,
    readerLength: 0.15,
    readerHeight: 0.03,
    hubHeight: 0.85,
    hubDiameter: 0.12,
    hubDepth: 0.1,
    armReach: 0.3,
    armDiameter: 0.038,
    mass: 60,
  },
  flap: {
    passageWidth: 0.6,
    cabinetWidth: 0.25,
    cabinetHeight: 1.05,
    cabinetLength: 1.3,
    readerWidth: 0.12,
    readerLength: 0.15,
    readerHeight: 0.03,
    leafHeight: 0.6,
    leafThickness: 0.012,
    leafClearance: 0.25,
    leafGap: 0.02,
    mass: 120,
  },
};
