import type { IAutoMovieMotionHumanCrossing } from "./IAutoMovieMotionHumanCrossing";

/** An airborne crossing over a shaped obstacle to the floor beyond it. */
export interface IAutoMovieMotionHumanCrossingJump {
  /** Discriminant: an airborne crossing of an obstacle. */
  kind: "jump";

  /** Subject of the fixed, shaped obstacle ahead. */
  obstacle: string;

  /** Apex above take-off, metres; the jump's default when absent. */
  apex?: IAutoMovieMotionHumanCrossing.ApexMetres;
}
