import { EQUINE_OBSTACLE_STEP } from "./EQUINE_OBSTACLE_STEP";

/**
 * Seconds of surplus flight a settled jump may keep: the 5 ms between the
 * flight samples `EquineObstacle.shortfall` reads, finer than which the
 * measurement does not resolve.
 */
export const EQUINE_JUMP_SETTLE: number = EQUINE_OBSTACLE_STEP;
