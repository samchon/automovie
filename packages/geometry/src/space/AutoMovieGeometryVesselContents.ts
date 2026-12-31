import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IVesselCut } from "../internal/vessel-contents/IVesselCut";
import { fillVessel } from "../internal/vessel-contents/fillVessel";
import { throwStream } from "../internal/vessel-contents/throwStream";

/**
 * What lies in a vessel, and what falls from it.
 *
 * How full a vessel is, how much leaves it and where that goes are stated. What is calculated is only how
 * it looks: a surface that stays level while the vessel tilts, and a stream that falls. So a drink, gravel
 * in a bucket and feed in a bag are one case.
 */
export namespace AutoMovieGeometryVesselContents {
  /** A closed surface around the room of the contents, in the axes of the vessel, whose Y is up. */
  export interface IProps {
    /** Corners, three numbers each, metres. */
    readonly positions: ArrayLike<number>;

    /** Three corners for each triangle. */
    readonly indices: ArrayLike<number>;
  }

  /** How full it is, and how it stands. */
  export interface IFilling {
    /** Unit direction that is up in the world, in the axes of the vessel. */
    readonly up: IAutoMovieVector3;

    /** Share of the room that is full. */
    readonly share: number;

    /** Greatest slope at which its surface stands still, degrees. Absent, 0, as for a liquid. */
    readonly repose?: number;
  }

  /** A plane in the axes of the vessel. */
  export interface ISurface {
    /** Unit normal, up. */
    readonly normal: IAutoMovieVector3;

    /** Where the plane crosses its normal through the origin, metres. */
    readonly height: number;
  }

  /** What is drawn of the contents. */
  export type ICut = IVesselCut;

  /** A room that is ready to be read. */
  export interface IPrepared {
    /** Cubic metres. */
    readonly volume: number;

    /**
     * Find the surface of the contents.
     */
    readonly surface: (filling: IFilling) => ISurface;

    /**
     * Cut out what lies below a surface.
     */
    readonly cut: (surface: ISurface) => ICut;

    /**
     * Read the share that stays below its lip while the given direction is up.
     */
    readonly holds: (up: IAutoMovieVector3, lip: IAutoMovieVector3) => number;

    /**
     * Prepare the tilt at which a share of the room reaches the lip.
     *
     * @param about Unit axis about which the vessel turns from upright, in its own axes.
     * @returns Degrees of the first tilt at which less than the share stays, within a third of a
     *   degree. It is 0 when more than fits is asked and 180 when the vessel never gives it away. At
     *   every tilt more than that third of a degree before it, the room holds the share less at most
     *   1/1024 of that share, so a shallower loss that is made good again is not told. Where rounding
     *   takes more of the volume, a loss of twice that rounding is not told either.
     */
    readonly tilts: (
      about: IAutoMovieVector3,
      lip: IAutoMovieVector3,
    ) => (share: number) => number;
  }

  /**
   * Prepare a room for its contents.
   */
  export function prepare(props: IProps): IPrepared {
    return fillVessel(props);
  }

  /** What leaves a vessel at one instant. */
  export interface IStream {
    /** Where it leaves, metres. */
    readonly from: IAutoMovieVector3;

    /** Its velocity there, metres per second. */
    readonly velocity: IAutoMovieVector3;

    /** Metres per second squared. */
    readonly gravity: IAutoMovieVector3;

    /** Cubic metres each second. */
    readonly flow: number;

    /** Metres along gravity after which it ends. */
    readonly falls: number;

    /**
     * Greatest distance between the thrown curve and its chords, metres. It sets how many even steps
     * of time the stream has. Absent, it is `falls / 1024`, or what 1024 chords reach if that needs
     * more of them.
     */
    readonly chordError?: number;

    /**
     * Upper bound on stream radius in metres, setting the minimum speed by steady
     * continuity `flow / (pi * maxRadius^2)`. Absent, falls back to `0.1` m/s.
     */
    readonly maxRadius?: number;
  }

  /** One place along a stream. */
  export interface IStreamPlace {
    readonly place: IAutoMovieVector3;

    /** Radius of a round stream with this flow, metres. */
    readonly radius: number;
  }

  /**
   * Read a stream as the curve of a thrown body, which gets thinner as it gets faster.
   *
   * @throws RangeError when a stated chord error needs more than 4194304 chords, or when a displacement
   *   leaves the binary64 range.
   */
  export function stream(props: IStream): readonly IStreamPlace[] {
    return throwStream(props);
  }
}
