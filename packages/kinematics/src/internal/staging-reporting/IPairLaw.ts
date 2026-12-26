import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";

/** What two units of solids have to keep. */
export interface IPairLaw extends AutoMovieKinematicsClearanceMeasuring.IDuty {
  /**
   * - `clear`: they keep a distance.
   * - `solid`: they may touch and give way by a depth.
   * - `inside`: one stays inside the other one.
   */
  readonly type: "clear" | "solid" | "inside";

  /** Whether the first one is what has to stay inside. It says nothing of the other two. */
  readonly isFirstInside: boolean;

  /** Metres, negative for a depth that is let through. */
  readonly gap: number;

  /** Metres by which they may fall short of it and still keep it: all of the declared tolerance that `gap` leaves. */
  readonly slack: number;

  /** Number of the statement that decided it, or -1 for the shared clearance and for a rig. */
  readonly statement: number;
}
