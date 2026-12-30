import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieModelLine } from "../model/declaration/IAutoMovieModelLine";
import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";

/**
 * Round or flat line routed between child occurrence ports that can move relative to each
 * other.
 *
 * Re-evaluated for every pose along the shortest valid path through {@link through}, hanging
 * in a catenary when {@link length} exceeds the taut distance.
 */
export interface IAutoMoviePartLine
  extends Pick<
    IAutoMovieModelLine,
    | "radius"
    | "section"
    | "length"
    | "hangs"
    | "color"
    | "roughness"
    | "density"
    | "share"
    | "matter"
    | "deviation"
  > {
  /** Starting anchor on a direct child occurrence port. */
  readonly from: IAutoMoviePartLine.IPlace;

  /** Ending anchor on a direct child occurrence port. */
  readonly to: IAutoMoviePartLine.IPlace;

  /** Ordered guides or round bodies the line passes between `from` and `to`. Absent, direct. */
  readonly through?: readonly IAutoMoviePartLine.IPass[];

  /** Named material supplying colour and roughness when omitted on the line. */
  readonly material?: string;

  /** Joints that keep this line taut. Absent, the line follows the pose. */
  readonly tension?: IAutoMoviePartLine.ITension;

  /** Draw choice conditions gating whether this line applies. */
  readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
}

export namespace IAutoMoviePartLine {
  /** A slide pulls the line and a hinge turns to preserve its length. */
  export interface ITension {
    /** Local slide join moving the pull point. */
    readonly leader: string;

    /** Local hinge join driven by line tension. */
    readonly follower: string;
  }

  /** Point attached to a direct child occurrence port. */
  export interface IPlace {
    /** Port of a direct child occurrence. */
    readonly at: IAutoMoviePartRef;

    /** Offset from the port origin in metres along the port's own axes. Absent, at the port. */
    readonly offset?: readonly [number, number, number];
  }

  /** Guide point or round support body along the line's path. */
  export interface IPass {
    /** Guide point or support centre attached to a direct child occurrence port. */
    readonly at: IAutoMoviePartLine.IPlace;

    /**
     * Round support moving with the port. Its axis and passing side use the
     * port's frame. Omit for a point guide.
     */
    readonly round?: IAutoMovieModelLine.IRound;
  }
}
