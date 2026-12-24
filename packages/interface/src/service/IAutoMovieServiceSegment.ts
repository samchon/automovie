import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * One run joining exactly two ports: a pipe, a duct, a conduit, a cable tray.
 *
 * The centre line is authored in world metres because that is what a clash is
 * measured in, and the section turns that line into the volume the run
 * actually occupies: a radius for a round one, an outline for any other. A run
 * that leaves the space it started in is expected to name the sleeve it went
 * through, which is the only way a wall can be shown to have been drilled on
 * purpose.
 */
export type IAutoMovieServiceSegment = IAutoMovieServiceSegment.IBase &
  (IAutoMovieServiceSegment.IRound | IAutoMovieServiceSegment.IProfiled);

/** What every run states, and its two kinds of section. */
export namespace IAutoMovieServiceSegment {
  /** What every run states. */
  export interface IBase {
    /** Stable segment identity within the network. */
    id: string;

    /** Id of the system this run belongs to. */
    system: string;

    /** Id of the port the medium leaves from; it must be `out` or `bidirectional`. */
    from: string;

    /** Id of the port the medium arrives at; it must be `in` or `bidirectional`. */
    to: string;

    /**
     * World centre line in metres with at least two finite points. Its endpoints
     * must lie within 1e-6 metres of their ports; consecutive points must be
     * farther apart than 1e-9 metres. Vertex-based crossing checks do not prove
     * continuous containment along every leg.
     *
     * @minItems 2
     */
    route: IAutoMovieVector3[];

    /**
     * Internal cross-section in square metres; greater than `0`.
     *
     * @exclusiveMinimum 0
     */
    section: number;

    /** Ids of the penetrations this run passes through, in no particular order. */
    penetrations: string[];
  }

  /** A round run. */
  export interface IRound {
    /**
     * Outer radius in metres used for clash and clearance; greater than `0`.
     *
     * @exclusiveMinimum 0
     */
    radius: number;
  }

  /** A run of any other section. */
  export interface IProfiled {
    /** Its outer section about the centre line. */
    profile: {
      /**
       * Corners in turn, metres from the centre line, `y` toward `up` and `x`
       * along `up × way`, where the way runs from `from` to `to`. It does not
       * cross itself, and a hollow in it is free for other runs, as in a tray.
       *
       * @minItems 3
       */
      outline: IAutoMovieVector2[];

      /**
       * World direction of the section's `y` on the first stretch, made square
       * to it. When absent or along that stretch, `y` points up, and along `+X`
       * where the stretch itself is upright. At each corner of the route the
       * section takes the least turn from one stretch to the next, so a level
       * duct stays level through every level bend.
       */
      up?: IAutoMovieVector3;
    };
  }
}
