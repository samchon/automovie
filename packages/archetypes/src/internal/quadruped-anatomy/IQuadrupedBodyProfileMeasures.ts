/*
 * Input contracts shared by the ox, camel and deer profile adapters.
 */
/**
 * Reference shape in metres; each adapter documents measured versus authored
 * fields.
 */
export interface IQuadrupedBodyProfileMeasures {
  /**
   * Reference withers height used to normalize all lengths.
   */
  withers: number;

  /**
   * Circular trunk's desired circumference.
   */
  girth: number;

  /**
   * Shoulder landmark to rear buttock landmark along the forward axis.
   */
  body: number;

  /**
   * Straight neck control length.
   */
  neck: number;

  /**
   * Neck cylinder radius, not circumference.
   */
  neckRadius: number;

  /**
   * Head capsule's complete axial extent, including both end caps.
   */
  head: number;

  /**
   * Desired head capsule diameter; strictly less than its axial extent.
   */
  headDiameter: number;

  /**
   * Straight tail control length.
   */
  tail: number;
}
