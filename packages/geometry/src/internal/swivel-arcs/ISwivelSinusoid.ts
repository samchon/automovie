/** `a + b cos φ + c sin φ` of a swivel `φ`. */
export interface ISwivelSinusoid {
  /** The constant term. */
  a: number;

  /** The cosine's coefficient. */
  b: number;

  /** The sine's coefficient. */
  c: number;
}
