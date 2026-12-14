/*
 * Steps within which the start, ahead along the walk's own way, closes it. A
 * step may land a quarter of itself off its prediction, so its chord reaches
 * `sqrt(1 + 1/16)` steps and one over exactly a step would pass the start.
 */
export const SOLID_INTERSECTION_WALK_CLOSING: number = 1.25;
