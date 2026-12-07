/*
 * Present a hand to a partner, as a hand is offered for a ring or a glove: the
 * palm goes, palm down and fingers forward, to where the arm reaches with the
 * upper arm hanging and the forearm level ahead, `INWARD` of the shoulder's
 * half width out from the midline, the upper arm's length below the shoulder,
 * the forearm and half the hand ahead, all from the body's own measure; it
 * stays the authored seconds and returns (`AutoMovieMotionHumanReach.arm`, the
 * elbow hanging). The approach and the return are free-space movements timed
 * over the hand's travel. Events: `ready` once presented, `relax` as it starts
 * back.
 */
/**
 * How far out from the midline the presented hand comes, as a share of the
 * shoulder's half width (provisional, missing: where a person offering a hand
 * for a ring holds it across the body; 0.3 brings the hand before the body's
 * middle, where either of a partner's hands takes it).
 */
export const INWARD: number = 0.3;
