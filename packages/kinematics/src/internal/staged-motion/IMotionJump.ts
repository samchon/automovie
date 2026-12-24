/** How the velocities of the links of a body change at one second. */
export interface IMotionJump {
  readonly second: number;

  /** For each link the map that gives a point of its frame the change of its velocity. */
  readonly changes: readonly Float64Array[];
}
