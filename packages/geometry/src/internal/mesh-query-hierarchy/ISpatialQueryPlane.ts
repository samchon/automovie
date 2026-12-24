/** A plane that every wanted entry reaches, with the distance that still counts. */
export interface ISpatialQueryPlane {
  /** Unit normal. */
  readonly normal: readonly number[];

  /** A point on the plane, near the subject. */
  readonly point: readonly number[];

  /** Largest distance from the plane at which an entry still counts. */
  readonly slack: number;
}
