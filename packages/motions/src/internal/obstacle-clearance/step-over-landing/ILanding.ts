/**
 * Where the ankles land along the path and the height they land on, metres in
 * the crossing frame.
 */
export interface ILanding {
  /**
   * The landing floor's height over the floor the step leaves.
   */
  height: number;

  /**
   * Both ankles' coordinate along the path.
   */
  z: number;
}
