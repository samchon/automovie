import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryNaturalSpline } from "../../../geometry/curve/AutoMovieGeometryNaturalSpline";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { derivative as derivativeViewHermite } from "../engineViewHermite/derivative";
import type { IOutlineStation } from "./IOutlineStation";
import { applyOutlineStation } from "./applyOutlineStation";
import { readOutlinePolynomial } from "./readOutlinePolynomial";
import { readOutlineStation } from "./readOutlineStation";
import { valueAt } from "./valueAt";

/** Read the value, parameter jets and any physical station jets. */
export function at(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
): IAutoMovieResult<IAutoMovieViewOutline.IReading, IAutoMovieGeometryError, null> {
  const mapped: IOutlineStation | null = !Number.isFinite(station)
    ? null
    : readOutlineStation(outline.parameter, station);
  const { bottom, top }: IAutoMovieViewOutline.IEnds = outline.ends;
  if (mapped === null)
    return refuseGeometry("measurement", `station ${station} overflows inside the source parameter domain`);
  const { x, change }: IOutlineStation = mapped;
  const pole: boolean = station === bottom || station === top;
  const polynomial: [number, number, number] | null = pole
    ? null
    : readOutlinePolynomial(outline, x);
  const value: number =
    polynomial === null ? valueAt(outline, station, x) : polynomial[0];
  const jet: [number, number] =
    polynomial !== null
      ? [polynomial[1], polynomial[2]]
      : outline.hermite === undefined
        ? AutoMovieGeometryNaturalSpline.derivative(outline.spline, x)
        : derivativeViewHermite(outline.hermite, x);
  let stationJet: [number, number] | null = null;
  let stationJetStatus: IAutoMovieViewOutline.IReading["stationJetStatus"] =
    pole ? "singular-pole" : "singular-parameter";
  if (change !== null && polynomial !== null) {
    if (applyOutlineStation(polynomial, mapped)) {
      stationJet = [polynomial[1], polynomial[2]];
      stationJetStatus = "regular";
    } else stationJetStatus = "overflowed";
  }
  const [lo, hi]: readonly [number, number] = outline.domain;
  return {
    success: true,
    value: {
      station,
      parameter: x,
      value,
      parameterJet: jet,
      stationJet,
      stationJetStatus,
      location: pole
        ? "pole"
        : change === null
          ? "parameter-endpoint"
          : station < lo || station > hi
            ? "extension"
            : station === lo || station === hi
              ? "endpoint"
              : "interior",
    },
  };
}
