/**
 * The distance from the plane under which a search that has stopped shrinking is taken as landed, mm: a path's frames are
 * computed in doubles, and far along a long path their rounding can hold the distance above a picometre.
 */
export const HUMAN_JOIN_LOOP_ADDRESS_FLOOR_MM: number = 1e-9;
