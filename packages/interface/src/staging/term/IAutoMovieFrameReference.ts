import type { IAutoMovieFrameAimed } from "./IAutoMovieFrameAimed";
import type { IAutoMovieFrameAligned } from "./IAutoMovieFrameAligned";
import type { IAutoMovieFrameBase } from "./IAutoMovieFrameBase";
import type { IAutoMovieFrameBetween } from "./IAutoMovieFrameBetween";
import type { IAutoMovieFrameBody } from "./IAutoMovieFrameBody";
import type { IAutoMovieFrameCarried } from "./IAutoMovieFrameCarried";
import type { IAutoMovieFrameDelayed } from "./IAutoMovieFrameDelayed";
import type { IAutoMovieFrameHeld } from "./IAutoMovieFrameHeld";
import type { IAutoMovieFrameMass } from "./IAutoMovieFrameMass";
import type { IAutoMovieFrameOffset } from "./IAutoMovieFrameOffset";
import type { IAutoMovieFrameProjected } from "./IAutoMovieFrameProjected";
import type { IAutoMovieFrameWorld } from "./IAutoMovieFrameWorld";

/**
 * A frame in which something is placed or which something else must meet.
 *
 * Every reference is read at the instant of the statement that uses it, so it
 * moves with what carries it. `IAutoMovieFrameHeld` alone reads another
 * instant, and `IAutoMovieFrameDelayed` alone reads some seconds before. Axes are right-handed. On a site `+Y` is the outward normal of its
 * surface, and in the world `+Y` points up.
 */
export type IAutoMovieFrameReference = (
  | IAutoMovieFrameWorld
  | IAutoMovieFrameBody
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
) & IAutoMovieFrameReference.ISharing;

export namespace IAutoMovieFrameReference {
  /** An optional name for the numeric inputs of a moving frame. */
  export interface ISharing {
    /**
     * Read the same frame declaration's numbers and scatter once per group
     * occurrence, named as in IAutoMovieNumberShared. Each use still reads
     * the moving frame at its own moment under its own symmetries.
     * Absent, each statement supplies its own draws.
     */
    readonly shared?: string;
  }
}
