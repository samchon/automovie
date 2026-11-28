import type { AutoMovieLoftViewSourceOutlines } from "./AutoMovieLoftViewSourceOutlines";
import type { AutoMovieLoftViewSourceSplit } from "./AutoMovieLoftViewSourceSplit";
import type { IAutoMovieViewOutline } from "./IAutoMovieViewOutline";

/**
 * Prepared fullness of a direct native view source. Shoulder uses one shared
 * share and optional cyclic departures. Top uses four quarter shares and
 * optional guide touch plus either one split per quarter or ordered split
 * lists. Touch and split coordinates share extent closure, while angle and
 * share use their own scalar maps. Keep the outlines unchanged during station
 * reads.
 */
export type IAutoMovieLoftViewSourceFullness =
  | IAutoMovieLoftViewSourceFullness.IShoulder
  | IAutoMovieLoftViewSourceFullness.ITop;

/** Named shapes of `IAutoMovieLoftViewSourceFullness`. */
export namespace IAutoMovieLoftViewSourceFullness {
  /** The `kind: "shoulder"` variant of `IAutoMovieLoftViewSourceFullness`. */
  export interface IShoulder {
    /** Selects one direct common shoulder law plus optional quarter departures. */
    kind: "shoulder";

    /**
     * Prepared dimensionless conic shoulder-share law used by all four quarters
     * before their declared departures.
     */
    owner: IAutoMovieViewOutline.IOutline;

    /**
     * Prepared dimensionless shoulder departures in cyclic +u/+v/-u/-v quarter
     * order, or null for four exact zero departures. Native reading adds each
     * departure to owner before applying the cap shoulder policy.
     */
    departures: AutoMovieLoftViewSourceOutlines | null;
  }

  /** The `kind: "top"` variant of `IAutoMovieLoftViewSourceFullness`. */
  export interface ITop {
    /**
     * Selects four independently authored top-view shoulder laws and optional
     * contact/split coordinates.
     */
    kind: "top";

    /**
     * Four prepared dimensionless shoulder-share laws in increasing quarter
     * order; with splits or pieces, each law owns the quarter's first conic
     * piece.
     */
    shoulders: AutoMovieLoftViewSourceOutlines;

    /**
     * Prepared guide contact offsets in chart millimetres, in +u/+v/-u/-v guide
     * order; null retains each guide's axis-line convention.
     */
    touch: AutoMovieLoftViewSourceOutlines | null;

    /**
     * One admitted [u,v,tangent-angle,following-shoulder] preparation per
     * quarter, or null when no single split was declared; cannot coexist with
     * pieces.
     */
    splits:
      | readonly [
          AutoMovieLoftViewSourceSplit,
          AutoMovieLoftViewSourceSplit,
          AutoMovieLoftViewSourceSplit,
          AutoMovieLoftViewSourceSplit,
        ]
      | null;

    /**
     * Ordered admitted split-point preparations per quarter, or null when
     * absent; an empty quarter list means one conic and the four lists preserve
     * authored phase order.
     */
    pieces:
      | readonly [
          readonly AutoMovieLoftViewSourceSplit[],
          readonly AutoMovieLoftViewSourceSplit[],
          readonly AutoMovieLoftViewSourceSplit[],
          readonly AutoMovieLoftViewSourceSplit[],
        ]
      | null;
  }
}
