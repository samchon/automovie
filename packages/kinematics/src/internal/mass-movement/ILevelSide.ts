/** A straight side of a level region, inside where `x * place.x + z * place.z <= most`. */
export interface ILevelSide {
  /** Outward unit direction. */
  readonly x: number;
  readonly z: number;

  /** Greatest product with it, metres. */
  readonly most: number;
}
