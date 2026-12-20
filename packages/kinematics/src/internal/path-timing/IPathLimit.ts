/** One joint's acceleration interval in joint units per second squared. */
export interface IPathLimit {
  /** First and second derivatives of the joint coordinate along the fixed path. */
  readonly tangent: number;
  readonly curvature: number;
  readonly minimum: number;
  readonly maximum: number;
}
