/**
 * How far a tracked person's root may move between two reads and still count
 * as at rest, metres. A numerical policy: the millimetre the balance margins
 * are reported in (`HumanBalance.TOLERANCE` resolves to half of it), far
 * below the shortest step and far above a placed root's round-off.
 */
export const WALK_APPROACH_REST_MOVE: number = 1e-3;
