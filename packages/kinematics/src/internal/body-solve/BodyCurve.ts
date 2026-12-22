/**
 * Fills the change of every actor and its rate at a time, or at the left limit of
 * that time.
 */
export type BodyCurve = (time: number, left: boolean, changes: readonly Float64Array[], rates: readonly Float64Array[]) => void;
