/** A joint's swing past its reach over one swivel turn. */
export interface ISwingWalk {
  /** Swivels, sorted within the turn, between which the walk starts. */
  readonly starts: readonly number[];

  /** The swing past the reach at its azimuth, less the tolerance, degrees. */
  readonly excess: (swivel: number) => number;

  /** Visit every part of the turn that the visitor does not skip. */
  readonly visit: (visitor: ISwingWalk.IVisitor) => void;
}
export namespace ISwingWalk {
  /** What a visit of the turn looks for. */
  export interface IVisitor {
    /** Whether a part whose excess stays from `low` to `high` holds nothing. */
    readonly skips: (low: number, high: number) => boolean;

    /**
     * Read a part whose excess is monotone, or, with a `bound`, one whose
     * excess stays that close to 0.
     */
    readonly read: (from: number, to: number, bound: number | null) => void;
  }
}
