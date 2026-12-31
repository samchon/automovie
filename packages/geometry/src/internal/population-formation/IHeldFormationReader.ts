import type { IHeldFormationPass } from "./IHeldFormationPass";

/** The state of a held sequence at a second, with the segments that a span passes. */
export interface IHeldFormationReader<State> {
  (t: number): State;

  /**
   * List the segments that act after `start`, up to and at `end`, in order. The
   * list is empty where the sequence holds one state all the time.
   */
  passes(start: number, end: number): readonly IHeldFormationPass[];
}
