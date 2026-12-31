/**
 * Length of a unit direction, or gap of a mean attitude, above which the rule of a frame is settled by a wide
 * margin. Below it that rule changes over to another one, so nothing bounds the frame there.
 */
export const SETTLED: number = 1e-5;
