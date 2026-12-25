import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPortLoop,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { chartConstructionPortCurve } from "../../internal/construction-port/chartConstructionPortCurve";
import { correspondenceConstructionPortCurve } from "../../internal/construction-port/correspondenceConstructionPortCurve";
import { curveConstructionPortCurve } from "../../internal/construction-port/curveConstructionPortCurve";
import type { IAutoMovieConstructionPortCurve } from "./IAutoMovieConstructionPortCurve";
import type { IAutoMovieConstructionSplitBand } from "./IAutoMovieConstructionSplitBand";

/** The existing radial port chart and angle/length clock correspondence. */
export namespace AutoMovieGeometryConstructionPortCurve {
  /**
   * The admitted loop's column addresses and unscaled inward chart directions.
   * Under default `shapeSampling: "columns"`, `shape.length` must equal
   * `count`; under `shapeSampling: "source"`, exact source knots read
   * `shape[(k * M) / count]` and intervening clocks sample the periodic cubic.
   */
  export function chart(
    loop: IAutoMovieConstructionPortLoop,
    count: number,
  ): IAutoMovieConstructionPortCurve.IChart {
    return chartConstructionPortCurve(loop, count);
  }

  /**
   * The port curve between its columns as well as at them: in the normalized
   * chart `X = (u - y0) / a`, `Y = (v - p0) / (sense b)` it is the polar curve
   * `r(c) (cos c, sin c)`, `r` the periodic cubic through the loop's shares
   * (`AutoMovieGeometryConstructionPortField.periodic`), or 1 for the plain
   * ellipse. Its clock at a chart point is that point's polar angle, so the
   * foot of a point on the curve is the point itself, and inside is `hypot(X,
   * Y) < r(atan2(Y, X))`.
   *
   * @param loop The admitted loop.
   * @param count The columns.
   * @param period The host's phase period, under which a chart phase is read on
   *   the branch nearest the centre; absent, as given.
   * @returns The curve, or the refusal when a share between columns is not
   *   positive.
   */
  export function curve(
    loop: IAutoMovieConstructionPortLoop,
    count: number,
    period: number | undefined,
  ): IAutoMovieResult<IAutoMovieConstructionPortCurve.ICurve, IAutoMovieGeometryError, null> {
    return curveConstructionPortCurve(loop, count, period);
  }

  /**
   * The actual operator's child phases, preserving its samples, searches and
   * refusal reasons.
   */
  export function correspondence(
    child: IAutoMovieConstructionSplitBand.ISide,
    loop: readonly AutoMovieVector3Tuple[],
    kind: "angle" | "length",
  ): IAutoMovieResult<number[], IAutoMovieGeometryError, null> {
    return correspondenceConstructionPortCurve(child, loop, kind);
  }
}
