/**
 * Each hold waypoint's arm coordinates, by its place among the context's
 * waypoints; absent at a waypoint that is no hold.
 */
export type IHolds = readonly (number[][] | undefined)[];
