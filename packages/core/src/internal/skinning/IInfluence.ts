export interface IInfluence {
  /*
   * The joint's index in the skin's joint list.
   */
  joint: number;

  /*
   * Its weight; 0 where the vertex is not bound to it.
   */
  weight: number;
}
