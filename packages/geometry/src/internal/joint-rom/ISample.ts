/*
 * The rotation's half-angle readings and its rest direction's cosine at one
 * swivel.
 */
export interface ISample {
  /**
   * The quaternion's vector part along the rest direction.
   */
  s: number;

  /**
   * The quaternion's scalar part.
   */
  w: number;

  /**
   * The rest direction's cosine with its image.
   */
  d: number;
}
