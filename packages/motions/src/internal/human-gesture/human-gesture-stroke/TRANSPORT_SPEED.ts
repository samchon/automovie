/**
 * A gesturing arm's elbow and wrist travel limit outside the stroke, m/s: the
 * preparation and the retraction last at least what keeps both under it, so
 * an arm carried far, as overhead, swings there instead of whipping
 * (provisional: the bound the gesture captures audit an elbow by, above which
 * an elbow carried to or from its stroke has whipped or flipped sides; first
 * set for the wave, now every gesture's).
 */
export const TRANSPORT_SPEED: number = 2.5;
