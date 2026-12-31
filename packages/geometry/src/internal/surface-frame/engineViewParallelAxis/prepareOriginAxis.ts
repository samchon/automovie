import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import type { IAutoMovieViewPart } from "../../../geometry/loft/IAutoMovieViewPart";
import { AutoMovieGeometryViewAxisJet } from "../../../geometry/surface/AutoMovieGeometryViewAxisJet";
import { AutoMovieGeometryViewOutline } from "../../../geometry/surface/AutoMovieGeometryViewOutline";
import { AutoMovieGeometryViewParameter } from "../../../geometry/surface/AutoMovieGeometryViewParameter";
import { findHiddenBends } from "../../curve/engineViewOutline/findHiddenBends";
import type { IOutlineStation } from "../../curve/engineViewOutlineRead/IOutlineStation";
import { applyOutlineStation } from "../../curve/engineViewOutlineRead/applyOutlineStation";
import { readOutlinePolynomial } from "../../curve/engineViewOutlineRead/readOutlinePolynomial";
import { valueAt } from "../../curve/engineViewOutlineRead/valueAt";
import { mapStation } from "../../curve/engineViewParameter/mapStation";
import { outsideParameter } from "../../curve/engineViewParameter/outsideParameter";
import { sameParameter } from "../../curve/engineViewParameter/sameParameter";

/** Prepared coordinate, naming the earlier ones whose curve or map it shares. */
interface ICoordinate {
  readonly index: number;
  readonly curve: IAutoMovieViewOutline.IOutline;
  readonly owner: number;
  readonly map: number;
}

/**
 * Translate a fixed plane along coordinate outlines of the station.
 *
 * A null coordinate equals the station itself. Outlines that several
 * coordinates share are prepared and read once.
 */
export function prepareOriginAxis(
  name: string,
  origin: Readonly<Record<"x" | "y" | "z", IAutoMovieViewPart.IOutline | null>>,
  u: AutoMovieVector3Tuple,
  v: AutoMovieVector3Tuple,
): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
  const U: AutoMovieVector3Tuple = [...u];
  const V: AutoMovieVector3Tuple = [...v];
  const names = ["x", "y", "z"] as const;
  const outcomes: Map<IAutoMovieViewPart.IOutline, IAutoMovieViewOutline.IResult> = new Map();
  const coordinates: ICoordinate[] = [];
  const heights: number[] = [];
  const errors: IAutoMovieGeometryError[] = [];
  const warnings: IAutoMovieGeometryError[] = [];
  for (const [index, coordinate] of names.entries()) {
    const declaration: IAutoMovieViewPart.IOutline | null = origin[coordinate];
    if (declaration === null) {
      heights.push(index);
      continue;
    }
    let source: IAutoMovieViewOutline.IResult | undefined = outcomes.get(declaration);
    if (source === undefined) {
      source = AutoMovieGeometryViewOutline.create(declaration);
      outcomes.set(declaration, source);
    }
    const locate = (finding: IAutoMovieGeometryError): IAutoMovieGeometryError => ({
      ...finding,
      path: finding.path.replace("$input", () => `$input.origin.${coordinate}`),
      reason: `${name} origin ${coordinate}: ${finding.reason}`,
    });
    warnings.push(...(source.warnings ?? []).map(locate));
    if (!source.success) {
      errors.push(...source.errors.map(locate));
      continue;
    }
    const curve: IAutoMovieViewOutline.IOutline = source.value;
    const { parameter } = curve;
    coordinates.push({
      index,
      curve,
      owner: coordinates.find((other) => other.curve === curve)?.index ?? index,
      map: coordinates.find(({ curve: other }) => parameter === undefined
        ? other.parameter === undefined
        : sameParameter(parameter, other.parameter))?.index ?? index,
    });
  }
  const reported = warnings.length === 0 ? {} : { warnings };
  if (errors.length !== 0)
    return { success: false, value: null, errors, ...reported };

  function at(station: number): IAutoMovieLoftSectionFrame {
    const point: AutoMovieVector3Tuple = [station, station, station];
    const xs: number[] = [];
    for (const { index, curve, owner, map } of coordinates) {
      if (map === index) {
        const x: number | null = mapStation(curve.parameter, station);
        if (x === null)
          throw new Error(`${name} origin ${names[index]!}: ${outsideParameter(curve.parameter!, station).message}`);
        xs[index] = x;
      }
      point[index] = owner === index ? valueAt(curve, station, xs[map]!) : point[owner]!;
    }
    return { origin: point, u: [...U], v: [...V] };
  }

  function jet(
    station: number,
    parameter?: IAutoMovieConstructionOutlineParameter,
  ): IAutoMovieViewAxisJet.IJet | null {
    const point: AutoMovieVector3Tuple = [station, station, station];
    const first: AutoMovieVector3Tuple = [0, 0, 0];
    const second: AutoMovieVector3Tuple = [0, 0, 0];
    const stations: IOutlineStation[] = [];
    for (const index of heights) {
      const change = AutoMovieGeometryViewParameter.transferJet(undefined, parameter, station);
      if (change === null || Math.abs(change[0]) === Infinity || Math.abs(change[1]) === Infinity)
        return null;
      [first[index], second[index]] = change;
    }
    for (const { index, curve, owner, map } of coordinates) {
      if (owner !== index) {
        point[index] = point[owner]!;
        first[index] = first[owner]!;
        second[index] = second[owner]!;
        continue;
      }
      if (map === index) {
        const x: number | null = mapStation(curve.parameter, station);
        if (x === null) return null;
        // A transfer can be regular even at a singular station parameter.
        const change = AutoMovieGeometryViewParameter.transferJet(curve.parameter, parameter, station);
        if (change === null) return null;
        stations[index] = { x, change, span: -1 };
      }
      const mapped: IOutlineStation = stations[map]!;
      const sample = readOutlinePolynomial(curve, mapped.x, mapped);
      if (!applyOutlineStation(sample, mapped)) return null;
      point[index] = station === curve.ends.bottom || station === curve.ends.top ? 0 : sample[0];
      first[index] = sample[1];
      second[index] = sample[2];
    }
    return AutoMovieGeometryViewAxisJet.fixed(
      { origin: point, u: [...U], v: [...V] },
      first,
      second,
    );
  }

  /**
   * Knots and turning points of every distinct outline, between which each coordinate only
   * rises or falls, and the stations that keep its bends from hiding behind a chord.
   *
   * A line of a wall is the origin and a cubic of the station in the fixed plane. If it keeps to
   * its chord by the deviation at both quarters, the cubic through these and both ends keeps to it
   * by 4/3 of that. Three coordinates that each hide a third of the deviation add less than 3/5,
   * so the line misses its chord by less than twice the deviation wherever it is read.
   */
  function marks(from: number, to: number, deviation: number): number[] {
    const stations: number[] = coordinates.flatMap(({ index, curve, owner }) =>
      owner === index
        ? [
            ...AutoMovieGeometryViewOutline.criticalStations(curve),
            ...findHiddenBends(curve, from, to, deviation / 3),
          ]
        : []);
    return [...new Set(stations)].sort((a, b) => a - b);
  }
  return { success: true, value: { at, jet, marks }, ...reported };
}
