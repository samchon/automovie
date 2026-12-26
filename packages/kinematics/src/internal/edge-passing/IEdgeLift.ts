import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import type { IRootSection } from "../root-carrying/IRootSection";

/** What a frame lacks in height just outside a relation that asks for a clearance there. */
export interface IEdgeLift {
  /** Number of the relation. */
  readonly statement: number;

  /** Which of its edges asks. */
  readonly edge: "begin" | "end";

  /** Which of its two frames moves away: 0 for `a`, 1 for `b`. */
  readonly moving: 0 | 1;

  /** Both frames, `a` first. One on something that moves by itself stands in the world where the contact has it. */
  readonly frames: readonly IAutoMovieResolvedFrame[];

  /** From the contact to the next second that decides the frame, or the reverse. */
  readonly interval: IAutoMovieMotionInterval;

  /** The second at which the whole height is wanted, inside of the interval. */
  readonly second: number;

  /** Metres that are missing there along the normal of `a`. */
  readonly height: number;

  /** Metres along the normal of `a` at which `b` is wanted there: its place in the contact and the stated distance. */
  readonly level: number;

  /** Whether nothing decides the frame behind this contact, so that it stays lifted to its end. */
  readonly lasts: boolean;

  /** What has the root of the frame's body there while the other frame does not go either, or `null`. */
  readonly held: IRootSection | null;
}
