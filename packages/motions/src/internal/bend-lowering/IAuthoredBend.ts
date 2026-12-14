/** Hand choice and local movement clock supplied by Base.lower. */
export interface IAuthoredBend {
  /** Whether the opposite hand braces on the thigh. */
  brace: boolean;
  /** Seconds from the start to deepest contact. */
  down: number;
  /** Seconds from the start through the return to upright. */
  duration: number;
}
