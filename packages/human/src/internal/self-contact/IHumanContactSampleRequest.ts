/** One joint's contact at one flexion, in degrees. */
export interface IHumanContactSampleRequest {
  /** Index in the context's `jobs`. */
  readonly job: number;
  readonly angle: number;
}
