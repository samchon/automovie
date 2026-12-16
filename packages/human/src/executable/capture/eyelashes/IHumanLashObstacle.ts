/** Posed triangles a lash must not cross, such as the globe. */
export interface IHumanLashObstacle {
  /** Positions, three per vertex, in the skin's frame, metres. */
  readonly positions: ArrayLike<number>;

  /** Triangles, three vertices each. */
  readonly indices: ArrayLike<number>;
}
