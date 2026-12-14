/** A rectangular walkable partition cell on the horizontal plane, metres. */
export interface IWalkingCell {
  min: { x: number; z: number };
  max: { x: number; z: number };
}
