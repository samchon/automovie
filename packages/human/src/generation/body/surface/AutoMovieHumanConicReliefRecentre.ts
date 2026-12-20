import type {
  IAutoMovieLoftRelief,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { humanConicReliefRecentreConvert } from "../../../internal/conic/conic-relief-recentre/humanConicReliefRecentreConvert";
import { humanConicReliefRecentreLay } from "../../../internal/conic/conic-relief-recentre/humanConicReliefRecentreLay";

/**
 * A family's relief nets re-expressed in the chart of a family re-centred on another origin line (`AutoMovieHumanConicRecentre`): the
 * same skin, each net written over a window of the new chart.
 *
 * What a net is to the chart (`IAutoMovieLoftRelief`, `AutoMovieGeometryLoftReliefCompose.point`): the skin at a chart address `(s, t)` is the
 * wall's point there moved by `h_k(s, t) e_k(t)` for every net `k`, all read at the one address. `e_k` is a fixed world axis, or with
 * `turn` the direction `cos(t - c) axis + sin(t - c) turn` about the window's middle `c`, which turns with the chart's phase. So the
 * origin enters a net three ways: its window is a rectangle of the chart, its heights are a tensor spline over that rectangle, and a
 * turning direction is a function of the chart's own angle.
 *
 * The re-expression, net by net in the stored order, each on the nets before it:
 * - the direction field keeps its law as a function of the chart's angle, `e'_k(t') = E_k(t')` with `E_k(t) = cos(t - c) axis +
 *   sin(t - c) turn`: a net cast square to its chart stays square to the new chart (a radial net is radial about the new origin), and a
 *   fixed axis is kept;
 * - a fixed axis moves the same skin point by the same vector, so its height at a new address is the stored height at the stored
 *   address of the same point of the skin before it (`carried`);
 * - a direction that changed cannot move the same point to the same place: the new height is the distance from the new figure's point
 *   before this net, along the new direction, to the stored skin with this net (`cast`), the same surface under another
 *   correspondence of its points. Within a section plane this is one unknown, the stored phase; where a direction leaves the section
 *   plane the stored station is unknown as well (`skew`);
 * - the window is the range of the new chart's angle that the stored window's two edges take on the skin before the net, over its
 *   stations, widened to the stored precision; a window that goes once round stays whole;
 * - the heights are the least squares of the net on that window against those targets, same rows and columns, on a grid of a few
 *   samples per span. Each target is taken from the new figure as fitted so far, so what one net leaves is carried to the next and
 *   does not accumulate.
 *
 * Not exact, and measured by the caller: a tensor spline in the stored chart is not one in the new chart, because the phase map depends
 * on the station and the radius; and a row of the window where no target exists (past the family's stations, or where the stored
 * section does not hold the new origin, as under a cap's pole) is left to the net's own fairness.
 */
export namespace AutoMovieHumanConicReliefRecentre {
  /** A world vector, mm or unit. */
  export type V3 = [number, number, number];

  /**
   * A wall without its reliefs, as a chart the conversion can read.
   */
  export interface ISkin {
    /** The path the wall is charted about: at a station, the chart's origin and its `u` and `v`. */
    axis: IAutoMovieViewAxis.IAxis;

    /** The bare wall's world point at a station, mm, and a phase, radians, of that chart. */
    point: (station: number, phase: number) => V3;

    /** The open range of stations `point` is defined on, mm. */
    stations: [number, number];
  }

  /**
   * What a conversion reads.
   */
  export interface IProps {
    /** The stored wall, about the stored origin. */
    stored: ISkin;

    /** The wall the converted nets stand on, about the new origin, on the same section planes. */
    made: ISkin;

    /** The stored nets, in the order they are composed. */
    reliefs: readonly IAutoMovieLoftRelief[];

    /** Target samples per span of a net, each way; absent, 4. */
    samples?: number;

    /** Applied to a net's new window and directions before it is fitted: the place to round them to the precision they are stored at. */
    lay?: (
      net: IAutoMovieLoftRelief,
      stored: IAutoMovieLoftRelief,
    ) => IAutoMovieLoftRelief;

    /** Applied to a fitted net before the next net reads it: the place to round its heights to the precision they are stored at. */
    store?: (
      net: IAutoMovieLoftRelief,
      stored: IAutoMovieLoftRelief,
    ) => IAutoMovieLoftRelief;
  }

  /**
   * One converted net with how it was converted.
   */
  export interface INet {
    /** The converted net, on the made wall's chart. */
    relief: IAutoMovieLoftRelief;

    /** How its targets were read (the namespace's text). */
    mode: "carried" | "cast" | "skew";

    /** Sampled rows that gave targets, and those that gave none. */
    rows: INetRows;

    /** The targets less the fitted net at the fit's own samples, mm. */
    residual: INetResidual;
  }

  /** The residual object of {@link INet}. */
  export type INetResidual = {
    /** Mean absolute residual over the observed samples, mm. */
    mean: number;

    /** Largest absolute residual, mm. */
    max: number;
  };

  /** The rows object of {@link INet}. */
  export type INetRows = {
    /** Sampled rows that gave targets. */
    observed: number;

    /** Sampled rows that gave none. */
    unobserved: number;

    /** Stored station of the first observed row, mm. */
    first: number;

    /** Stored station of the last observed row, mm. */
    last: number;
  };

  /**
   * A stored net's window and directions in the made chart, its heights zero: the window is the range of the made chart's angle that
   * the stored window's edges take on the stored skin before the net, over the sampled stations, widened outward to four decimals
   * (about its stored middle when the edges stay mirror images about it, so a net stored as its own mirror image keeps its form); a
   * window that goes once round is kept; a turning direction keeps its law in the chart's angle, turned to the new middle.
   *
   * @param props The conversion's inputs.
   * @param index The net's place in the stored order.
   */
  export function lay(props: IProps, index: number): IAutoMovieLoftRelief {
    return humanConicReliefRecentreLay(props, index);
  }

  /**
   * Every stored net re-expressed on the made wall, in the stored order (the namespace's text).
   */
  export function convert(props: IProps): INet[] {
    return humanConicReliefRecentreConvert(props);
  }
}
