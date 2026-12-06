/**
 * How far a tracked person's heading may turn between two reads and still
 * count as at rest, degrees. A numerical policy: a tenth of a degree carries
 * a shoulder, about 0.2 m from the root, by 0.35 mm, under `REST_MOVE`, so a
 * turn is read at least as finely as a move.
 */
export const WALK_APPROACH_REST_TURN: number = 0.1;
