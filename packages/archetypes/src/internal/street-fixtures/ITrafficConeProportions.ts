/** A traffic cone's measures as shares of its height. */
export interface ITrafficConeProportions {
  /** The side of its square base. */
  base: number;

  /** The cone's diameter at its foot. */
  foot: number;

  /** The cone's diameter at its top. */
  top: number;

  /** The base plate's thickness. */
  plate: number;
}
