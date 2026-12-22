import type { QuadrupedProportion } from "./QuadrupedProportion";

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
  neckRadius: QuadrupedProportion;

  /**
   * Head capsule's complete axial extent, including both end caps.
   */
  head: number;

  /**
   * Head capsule's radius; less than half of its axial extent. Here and in
   * `neckRadius` an expression states a radius that the compiler finds.
   */
  headRadius: QuadrupedProportion;

  /**
   * Straight tail control length.
   */
  tail: number;
}
