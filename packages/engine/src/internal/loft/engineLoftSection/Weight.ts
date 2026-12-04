/*
 * Both primal weights survive rounding independently; the last two are
 * native-weight derivatives.
 */
export type Weight = readonly [number, number, number, number];
