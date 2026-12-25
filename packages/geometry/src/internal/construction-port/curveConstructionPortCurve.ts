import type {
  IAutoMovieConstructionPortLoop,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionPortCurve,
} from "../../geometry/construction/IAutoMovieConstructionPortCurve";
import type {
  IAutoMovieConstructionPortField,
} from "../../geometry/construction/IAutoMovieConstructionPortField";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { solidCycleShift } from "../solid-cycle/solidCycleShift";
import type { ICurveConstructionPortCurveAtResult } from "./ICurveConstructionPortCurveAtResult";
import type { ICurveConstructionPortCurveColumns } from "./ICurveConstructionPortCurveColumns";
import type { ICurveConstructionPortCurveDirectionResult } from "./ICurveConstructionPortCurveDirectionResult";
import { chartConstructionPortCurve } from "./chartConstructionPortCurve";
import { constantConstructionPortField } from "./constantConstructionPortField";
import { periodicConstructionPortField } from "./periodicConstructionPortField";
import {
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";

export function curveConstructionPortCurve(
  loop: IAutoMovieConstructionPortLoop,
  count: number,
  period: number | undefined,
): IAutoMovieResult<IAutoMovieConstructionPortCurve.ICurve, IAutoMovieGeometryError, null> {
  if (loop.bend !== undefined)
    return refuseGeometry(
      "construction",
      "a bent loop is read unbent on its sheared host chart, which only a port prepares",
    );
  const shape: number[] | undefined = loop.shape;
  const sourceShape: boolean = loop.shapeSampling === "source";
  if (shape !== undefined) {
    if (sourceShape) {
      if (shape.length < 3 || shape.some((x: number): boolean => x <= 0))
        return refuseGeometry(
          "construction",
          "the port curve's source shape requires at least 3 positive shares",
        );
    } else if (
      shape.length !== count ||
      shape.some((x: number): boolean => x <= 0)
    ) {
      return refuseGeometry(
        "construction",
        `the port curve's shape is not ${count} positive shares, one per column`,
      );
    }
  }
  const share: IAutoMovieConstructionPortField.IField =
    shape === undefined
      ? constantConstructionPortField(1)
      : periodicConstructionPortField(shape);
  if (share.bounds[0] <= 0)
    return refuseGeometry(
      "construction",
      "the port curve's share between columns is not positive everywhere",
    );
  const columns: ICurveConstructionPortCurveColumns = chartConstructionPortCurve(
    loop,
    count,
    share,
  );
  const y0: number = loop.centre.station * 1000;
  const p0: number = loop.centre.phase;
  const a: number = loop.semi.stationMetres * 1000;
  const b: number = loop.semi.phaseRadians;
  const s: number = loop.sense;
  const turn: number = 2 * Math.PI;

  /** Normalize a chart point, its phase on the branch nearest the centre. */
  function normal(u: number, v: number): [number, number] {
    return [(u - y0) / a, (solidCycleShift(v, p0, period) - p0) / (s * b)];
  }
  const value: IAutoMovieConstructionPortCurve.ICurve = {
    ...columns,
    reach: [y0 - share.bounds[1] * a, y0 + share.bounds[1] * a],
    semi: a,
    share,
    at: (psi: number): ICurveConstructionPortCurveAtResult => {
      const [r, r1, r2]: [number, number, number] = share.at(psi);
      const cos: number = cosBinary64(psi);
      const sin: number = sinBinary64(psi);
      return {
        point: [y0 + r * a * cos, p0 + r * s * b * sin],
        first: [a * (r1 * cos - r * sin), s * b * (r1 * sin + r * cos)],
        second: [
          a * (r2 * cos - 2 * r1 * sin - r * cos),
          s * b * (r2 * sin + 2 * r1 * cos - r * sin),
        ],
      };
    },
    direction: (psi: number): ICurveConstructionPortCurveDirectionResult => {
      const cos: number = cosBinary64(psi);
      const sin: number = sinBinary64(psi);
      return {
        d: [-a * cos, -s * b * sin],
        first: [a * sin, -s * b * cos],
        second: [a * cos, s * b * sin],
      };
    },
    clock: (u: number, v: number): number => {
      const [X, Y]: [number, number] = normal(u, v);
      const psi: number = atan2Binary64(Y, X);
      return psi < 0 ? psi + turn : psi;
    },
    inside: (u: number, v: number): boolean => {
      const [X, Y]: [number, number] = normal(u, v);
      const rho: number = hypotBinary64(X, Y);
      return rho === 0 || rho < share.at(atan2Binary64(Y, X))[0];
    },
  };
  return { success: true, value };
}
