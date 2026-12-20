/*
 * One axis's normal-over-scale quotient as a significand ratio and a binary
 * exponent, so the common exponent can be chosen before rounding.
 */
export interface IScaledRatio {
  value: number;
  exponent: number;
}
