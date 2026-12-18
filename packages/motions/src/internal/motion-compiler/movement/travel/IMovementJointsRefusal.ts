import type { MovementError } from "../MovementError";

/** Why a rig cannot play its travels, and how far it can. */
export interface IMovementJointsRefusal {
  /** The last second every joint is proven at; undefined when there is none. */
  readonly until: number | undefined;

  /** What stops the rig there. */
  readonly findings: readonly MovementError[];
}
