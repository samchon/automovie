/**
 * The system's answer to a unit offset and to a unit velocity.
 *
 * It is linear, so an offset `x` that arrives at `v` stands at
 * `held x + carried v`.
 */
export interface ILandingSettling {
  /** The share of the offset that is left. */
  readonly held: number;

  /** The offset a unit velocity has made, seconds. */
  readonly carried: number;

  /** The rate of `held`, per second. */
  readonly heldRate: number;

  /** The rate of `carried`. */
  readonly carriedRate: number;
}
