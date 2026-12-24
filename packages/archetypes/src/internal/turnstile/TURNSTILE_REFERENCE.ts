import type { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";

/**
 * One authored layout of each kind for display and tests. Authored values, not
 * measured from any product.
 */
export const TURNSTILE_REFERENCE: {
  readonly [Kind in AutoMovieArchetypeTurnstile.Kind]: AutoMovieArchetypeTurnstile.IReference<Kind>;
} = {
  tripod: {
    passageWidth: 0.55,
    cabinetWidth: 0.22,
    cabinetHeight: 1.0,
    cabinetLength: 0.9,
    plinthHeight: 0.06,
    lidThickness: 0.006,
    cabinetRecess: 0.01,
    endRadius: 0.08,
    readerInset: 0.03,
    readerWidth: 0.12,
    readerLength: 0.15,
    readerHeight: 0.03,
    armHeight: 0.85,
    hubReach: 0.055,
    hubDiameter: 0.09,
    armLength: 0.42,
    armDiameter: 0.036,
    mass: 60,
  },
  flap: {
    passageWidth: 0.65,
    cabinetWidth: 0.25,
    cabinetHeight: 1.05,
    cabinetLength: 1.3,
    plinthHeight: 0.06,
    lidThickness: 0.006,
    cabinetRecess: 0.01,
    endRadius: 0.08,
    readerInset: 0.03,
    readerWidth: 0.12,
    readerLength: 0.15,
    readerHeight: 0.03,
    leafHeight: 0.6,
    leafThickness: 0.012,
    leafClearance: 0.25,
    leafGap: 0.02,
    postDiameter: 0.036,
    bearingHeight: 0.02,
    mass: 120,
  },
};
