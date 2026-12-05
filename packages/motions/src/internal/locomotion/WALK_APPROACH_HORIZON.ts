/**
 * How far ahead a tracked person's placed root is read for where they come to
 * rest, seconds. A numerical policy bounding the scan at `HORIZON /
 * REST_STEP` reads: a minute, longer than any one shot a follower is planned
 * in, so a leader still moving after it is followed to where they are then.
 */
export const WALK_APPROACH_HORIZON: number = 60;
