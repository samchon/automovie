/** Fills the change of a body and its rate at a time, or at the left limit of that time. */
export type BodyCurve = (time: number, left: boolean, change: Float64Array, rate: Float64Array) => void;
