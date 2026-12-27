import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IPairMeeting } from "../staging-reporting/IPairMeeting";
import type { ISolidUnit } from "../staging-reporting/ISolidUnit";
import type { ITouch } from "../staging-reporting/ITouch";
import type { IUnitShapes } from "../staging-reporting/IUnitShapes";
import type { IPairTable } from "./IPairTable";

/** What the pairs of every movement of one staging at its seconds have in common. */
export interface IPairGround {
  /** All units of solids, in the order of the bodies. */
  readonly all: readonly ISolidUnit[];

  /** Their solids as a distance needs them. */
  readonly shapes: IUnitShapes;

  /** The meetings that happen. */
  readonly meetings: readonly IPairMeeting[];

  /** Rising seconds at which something begins, ends or changes its group, whatever moves. */
  readonly cuts: readonly number[];

  /** The links that may touch each other in a movement. One that two movements have is the same touch. */
  readonly touchesOf: (context: IMeasureContext) => readonly ITouch[];

  /**
   * What holds around a second for some touches. It is the same one as before where the same
   * bodies, meetings and touches count.
   */
  readonly during: (
    second: number,
    touches: readonly ITouch[],
    /** End of an adjacent positive span with no readable interior second. */
    until?: number,
  ) => IPairTable.IDuring;

  /** List the pairs of whole links for one of these, where some bodies move. */
  readonly pairsOf: (
    during: IPairTable.IDuring,
    moves: readonly boolean[],
  ) => readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[];
}
