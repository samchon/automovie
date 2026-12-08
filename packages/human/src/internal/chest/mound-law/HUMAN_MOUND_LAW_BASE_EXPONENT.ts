/**
 * The power of the volume ratio a base radius grows by: the slope of `ln diameter` on `ln volume` through the four cup groups' means
 * of the breast CT study (`(ln 324.7, ln 11.1)`, `(ln 467.9, ln 11.4)`, `(ln 803.1, ln 13.0)`, `(ln 1203.7, ln 13.7)`: 0.1732 /
 * 1.004). Prone breasts, group means, read from a summary of the paper: a provisional prior, to be replaced by a regression on
 * individual women when one is read.
 */
export const HUMAN_MOUND_LAW_BASE_EXPONENT: number = 0.17;
