/** Precompute a simulation archive from an authored production module. */
export interface IAutoMoviePhysicsCommand {
  /** Selects the physics operation. */
  command: "physics";

  /** Remaining command arguments in their original order. */
  args: string[];
}
