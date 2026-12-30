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
import type { IAutoMovieViewParallelAxis } from "../../../geometry/loft/IAutoMovieViewParallelAxis";
import { AutoMovieGeometryViewAxisJet } from "../../../geometry/surface/AutoMovieGeometryViewAxisJet";
import { AutoMovieGeometryViewOutline } from "../../../geometry/surface/AutoMovieGeometryViewOutline";
import { AutoMovieGeometryViewParameter } from "../../../geometry/surface/AutoMovieGeometryViewParameter";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import type { IOutlineStation } from "../../curve/engineViewOutlineRead/IOutlineStation";
import { applyOutlineStation } from "../../curve/engineViewOutlineRead/applyOutlineStation";
import { readOutlinePolynomial } from "../../curve/engineViewOutlineRead/readOutlinePolynomial";
import { valueAt } from "../../curve/engineViewOutlineRead/valueAt";
import { mapStation } from "../../curve/engineViewParameter/mapStation";
import { sameParameter } from "../../curve/engineViewParameter/sameParameter";
import { mapGeometryFailureReason } from "../../geometry-result/mapGeometryFailureReason";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";

/** Admit fixed planes and their coordinate curves. */
export function create(
  origin: IAutoMovieViewParallelAxis.IOrigin,
  u: AutoMovieVector3Tuple,
  v: AutoMovieVector3Tuple,
): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
  const U: AutoMovieVector3Tuple = [...u];
  const V: AutoMovieVector3Tuple = [...v];
  const tolerance: number = 64 * Number.EPSILON;
  const normU: number = hypotBinary64(U[0], U[1], U[2]);
  const normV: number = hypotBinary64(V[0], V[1], V[2]);
  // Short-circuit the dot product until both unit lengths have passed.
  const orthonormal: boolean =
    Math.abs(normU - 1) <= tolerance &&
    Math.abs(normV - 1) <= tolerance &&
    Math.abs(U[0] * V[0] + U[1] * V[1] + U[2] * V[2]) <= tolerance;
  if (!orthonormal)
    return refuseGeometry("surface", "parallel chart directions must be unit and perpendicular");
  const curves: IAutoMovieViewOutline.IOutline[] = [];
  const declarations: IAutoMovieViewParallelAxis.IOrigin["x"][] = [];
  const outcomes: IAutoMovieViewOutline.IResult[] = [];
  const warnings: IAutoMovieGeometryError[] = [];
  const maps: number[] = [];
  const owners: number[] = [];
  for (const coordinate of ["x", "y", "z"] as const) {
    const declaration = origin[coordinate];
    const prior: number = declarations.indexOf(declaration);
    const source: IAutoMovieViewOutline.IResult =
      prior < 0 ? AutoMovieGeometryViewOutline.create(declaration) : outcomes[prior]!;
    const describe = (reason: string): string => `parallel origin ${coordinate}: ${reason}`;
    for (const warning of source.warnings ?? [])
      warnings.push({ ...warning, reason: describe(warning.reason) });
    if (!source.success) {
      const failure = mapGeometryFailureReason(source, describe);
      return warnings.length ? { ...failure, warnings } : failure;
    }
    const parameter = source.value.parameter;
    const shared: number = curves.findIndex((other) => parameter === undefined
      ? other.parameter === undefined : sameParameter(parameter, other.parameter));
    maps.push(shared < 0 ? curves.length : shared);
    owners.push(prior < 0 ? curves.length : prior);
    declarations.push(declaration);
    outcomes.push(source);
    curves.push(source.value);
  }
  function coordinateAt(c: number, station: number): number {
    const x: number | null = mapStation(curves[c]!.parameter, station);
    if (x === null)
      throw new Error(`parallel origin ${c}: station ${station} overflows inside the source parameter domain`);
    return x;
  }
  function at(station: number): IAutoMovieLoftSectionFrame {
    const point: AutoMovieVector3Tuple = [0, 0, 0];
    const xs: number[] = [];
    for (let c: number = 0; c < 3; ++c) {
      const map: number = maps[c]!;
      if (map === c) xs[c] = coordinateAt(c, station);
      point[c] = owners[c] === c ? valueAt(curves[c]!, station, xs[map]!) : point[owners[c]!]!;
    }
    return { origin: point, u: [...U], v: [...V] };
  }
  const value: IAutoMovieViewAxis.IAxis = {
    at,
    jet: (
      station: number,
      parameter?: IAutoMovieConstructionOutlineParameter,
    ): IAutoMovieViewAxisJet.IJet | null => {
      const point: AutoMovieVector3Tuple = [0, 0, 0];
      const first: AutoMovieVector3Tuple = [0, 0, 0];
      const second: AutoMovieVector3Tuple = [0, 0, 0];
      const stations: IOutlineStation[] = [];
      for (let c: number = 0; c < 3; ++c) {
        const owner: number = owners[c]!;
        if (owner !== c) {
          point[c] = point[owner]!;
          first[c] = first[owner]!;
          second[c] = second[owner]!;
          continue;
        }
        const curve: IAutoMovieViewOutline.IOutline = curves[c]!;
        const map: number = maps[c]!;
        if (map === c) {
          const x: number | null = mapStation(curve.parameter, station);
          if (x === null) return null;
          // A transfer can be regular even at a singular station parameter.
          const change = AutoMovieGeometryViewParameter.transferJet(curve.parameter, parameter, station);
          if (change === null) return null;
          stations[c] = { x, change, span: -1 };
        }
        const mapped: IOutlineStation = stations[map]!;
        const sample = readOutlinePolynomial(curve, mapped.x, mapped);
        if (!applyOutlineStation(sample, mapped)) return null;
        point[c] = station === curve.ends.bottom || station === curve.ends.top ? 0 : sample[0];
        first[c] = sample[1];
        second[c] = sample[2];
      }
      return AutoMovieGeometryViewAxisJet.fixed(
        { origin: point, u: [...U], v: [...V] },
        first,
        second,
      );
    },
  };
  return warnings.length ? { success: true, value, warnings } : { success: true, value };
}
