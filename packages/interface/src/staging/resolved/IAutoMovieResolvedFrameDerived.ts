import type { IAutoMovieFrameAimed } from "../term/IAutoMovieFrameAimed";
import type { IAutoMovieFrameAligned } from "../term/IAutoMovieFrameAligned";
import type { IAutoMovieFrameBase } from "../term/IAutoMovieFrameBase";
import type { IAutoMovieFrameBetween } from "../term/IAutoMovieFrameBetween";
import type { IAutoMovieFrameCarried } from "../term/IAutoMovieFrameCarried";
import type { IAutoMovieFrameDelayed } from "../term/IAutoMovieFrameDelayed";
import type { IAutoMovieFrameHeld } from "../term/IAutoMovieFrameHeld";
import type { IAutoMovieFrameMass } from "../term/IAutoMovieFrameMass";
import type { IAutoMovieFrameOffset } from "../term/IAutoMovieFrameOffset";
import type { IAutoMovieFrameProjected } from "../term/IAutoMovieFrameProjected";
import type { AutoMovieResolvedNumbers } from "./AutoMovieResolvedNumbers";
import type { IAutoMovieResolvedFrame } from "./IAutoMovieResolvedFrame";

/** A frame that a rule makes from other frames. */
export interface IAutoMovieResolvedFrameDerived {
  /** The variant. */
  readonly type: "derived";

  /** The rule with its numbers, as it was declared. */
  readonly rule: AutoMovieResolvedNumbers<
    | IAutoMovieFrameMass
    | IAutoMovieFrameOffset
    | IAutoMovieFrameCarried
    | IAutoMovieFrameAligned
    | IAutoMovieFrameBetween
    | IAutoMovieFrameAimed
    | IAutoMovieFrameProjected
    | IAutoMovieFrameHeld
    | IAutoMovieFrameDelayed
    | IAutoMovieFrameBase
  >;

  /** The frames that the rule names, in the order of its fields. */
  readonly of: readonly IAutoMovieResolvedFrame[];

  /** Numbers of the bodies that the rule names. */
  readonly bodies: Int32Array;

  /** Numbers of the statements that the rule leaves out. */
  readonly statements: Int32Array;

  /**
   * Number of the moment that the rule reads, -1 when it reads none. In a compiled
   * motion it is the number of the entry in its `instants`.
   */
  readonly moment: number;
}
