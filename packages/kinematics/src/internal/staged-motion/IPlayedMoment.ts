import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IPlacedBody } from "./IPlacedBody";
import type { ISection } from "./ISection";

/** The computed bodies at one second of a motion, as seen from one side. */
export interface IPlayedMoment {
  /** The second, brought into the motion. */
  readonly second: number;

  /** The side that is inside the motion there. */
  readonly side: AutoMovieCompilerSide;

  /** What holds then. */
  readonly section: ISection;

  /** The bodies that exist then, by number. */
  readonly bodies: ReadonlyMap<number, IPlacedBody>;
}
