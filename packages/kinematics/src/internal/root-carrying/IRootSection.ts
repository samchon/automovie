import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IPlayedWay } from "../way-playing/IPlayedWay";

/** A time in which one thing gives the root of a body its place. */
export interface IRootSection {
  /** Number of the body. */
  readonly body: number;

  /** Its seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** Number of the relation in whose holder's axes the root is written, or -1 for the world. */
  readonly holder: number;

  /** How many bodies are placed before it, one from the other. */
  readonly depth: number;

  /**
   * What gives the place.
   *
   * - A way: the root follows it.
   * - `base`: a stated base has the places of the root.
   * - A number: this relation holds the root in every direction.
   * - `rest`: nothing does, so it stays where it was last, on what bears it.
   */
  readonly by: IPlayedWay | "base" | number | "rest";

  /** Set where the places of a `base` lie in the axes of what bears the body already. Absent, they lie in the world. */
  readonly in?: "bearer";

  /** A mass leads this root throughout one unsupported interval in the world. */
  readonly flight?: true;
}
