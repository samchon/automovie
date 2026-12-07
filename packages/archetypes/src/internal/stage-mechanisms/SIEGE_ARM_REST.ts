/*
 * A throwing engine's frame and arm, and the swing of its arm: the arm turns on
 * its axle across `X` at the frame's top, its long end toward `+Z` at rest,
 * level; a positive travel raises the long end. The engine is cocked by turning
 * the long end down and released to swing up.
 *
 * The arm as a pendulum: the counterweight (a trebuchet's) hangs plumb from the
 * short end and acts on the arm at its pin; the beam is a uniform bar; the
 * stone sits in the pouch at the long end. Gravity alone turns it, no friction
 * or drag being read.
 */
/**
 * The arm's travel at rest, its long end straight up, its centre of mass on
 * the short side lowest: a quarter turn.
 */
export const SIEGE_ARM_REST: number = 90;
