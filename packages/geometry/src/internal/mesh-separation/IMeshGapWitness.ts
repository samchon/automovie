/** Winning feature and shares recorded during a triangle-pair distance search. */
export interface IMeshGapWitness {
  /** 0 = edge-edge, 1 = corner of first vs face of second, 2 = corner of second vs face of first. */
  kind: 0 | 1 | 2;

  /** Packed corner offsets (0, 3, or 6) of the winning feature. */
  i: number;
  j: number;
  k: number;
  l: number;

  /** Edge shares `(s, t)` or barycentric weights `(w0, w1, w2)`. */
  s0: number;
  s1: number;
  s2: number;

  /** Unscaled corners of the winning pair, retained without rereading triangle getters. */
  firstCorners?: Float64Array;
  secondCorners?: Float64Array;
}
