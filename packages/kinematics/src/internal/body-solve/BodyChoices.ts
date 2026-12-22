/**
 * What a solve chose for each freedom of the holds, by the name of the freedom.
 * There is one value for each of its motions. Zero is the reference and one is
 * half of the motion's range, as for a joint.
 */
export type BodyChoices = ReadonlyMap<string, Float64Array>;
