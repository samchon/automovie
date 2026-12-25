import type { IAutoMovieStagedState } from "@automovie/interface";

import type { ILooseCourse } from "../loose-running/ILooseCourse";
import type { IMovement } from "./IMovement";

/** Where one movement goes on when a leg begins, in the numbers of the plan of that leg. */
export interface IOpenedLeg {
  /** Number of the moment at which the leg begins. */
  readonly moment: number;

  /**
   * Numbers of the bodies that begin there. Every other one has its whole curves in `finished`.
   * At the begin of a staging these are all bodies.
   */
  readonly bodies: ReadonlySet<number>;

  /** The state of all bodies there, read from the left, or `null` at the begin of a staging. */
  readonly state: IAutoMovieStagedState | null;

  /**
   * The finished curves: up to the second of the leg for bodies that begin there, and whole ones for
   * all others. The layer of the additions is empty, because it is laid anew from their laws.
   * `null` at the begin of a staging.
   */
  readonly finished: IMovement | null;

  /**
   * What moved by itself: up to the second of the leg where one of its bodies begins there, else whole.
   * Of the last run `end`, `fits`, `parted` and `kept` lead on.
   */
  readonly loose: readonly ILooseCourse[];
}
