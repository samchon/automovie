import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionFrame } from "../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../geometry/loft/IAutoMovieViewAxisJet";
import type { IAutoMovieViewOutline } from "../../geometry/loft/IAutoMovieViewOutline";
import { AutoMovieGeometryViewOutline } from "../../geometry/surface/AutoMovieGeometryViewOutline";
import { AutoMovieGeometryViewOutlineRead } from "../../geometry/surface/AutoMovieGeometryViewOutlineRead";
import { AutoMovieGeometryViewParameter } from "../../geometry/surface/AutoMovieGeometryViewParameter";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";
import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { ROLL_VIEW_AXIS_MINIMUM_RELATIVE_NORMAL } from "./ROLL_VIEW_AXIS_MINIMUM_RELATIVE_NORMAL";

export function rollViewAxis(
  base: IAutoMovieViewAxis.IAxis,
  from: number,
  to: number,
  up: AutoMovieVector3Tuple,
): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
  // The separation `to - from` overflows binary64 where the stations straddle
  // zero farther apart than the largest double.
  if (to <= from || (from < 0 && to > Number.MAX_VALUE + from))
    return refuseGeometry("surface", "material roll needs increasing stations with positive separation");
  const scale: number = Math.max(...up.map(Math.abs));
  if (scale <= 0)
    return refuseGeometry("surface", "material roll target is zero");
  const target: AutoMovieVector3Tuple = up.map(
    (value: number): number => value / scale,
  ) as AutoMovieVector3Tuple;
  const end: IAutoMovieLoftSectionFrame = base.at(to);
  const cosine: number = end.u.reduce(
    (sum: number, value: number, i: number): number => sum + value * target[i]!,
    0,
  );
  const sine: number = end.v.reduce(
    (sum: number, value: number, i: number): number => sum + value * target[i]!,
    0,
  );
  const projection: number = hypotBinary64(cosine, sine);
  const targetNorm: number = hypotBinary64(...target);
  if (projection <= ROLL_VIEW_AXIS_MINIMUM_RELATIVE_NORMAL * targetNorm)
    return refuseGeometry("surface", `material roll target relative normal projection ${projection / targetNorm} must exceed ${ROLL_VIEW_AXIS_MINIMUM_RELATIVE_NORMAL} for direction conditioning`);
  const measured: number = atan2Binary64(sine, cosine);
  const angle: number = measured === -Math.PI ? Math.PI : measured;
  if (angle === 0) return { success: true, value: base };
  const prepared: IAutoMovieViewOutline.IResult =
    AutoMovieGeometryViewOutline.create({
      knots: [
        {
          site: "material roll start",
          station: from,
          value: 0,
          jet: { first: 0, second: 0 },
        },
        {
          site: "material roll end",
          station: to,
          value: angle,
          jet: { first: 0, second: 0 },
        },
      ],
    });
  if (!prepared.success)
    return {
      ...prepared,
      errors: prepared.errors.map((error) => ({
        ...error,
        reason: `material roll ${error.contract}: ${error.reason}`,
      })),
    };
  const source: IAutoMovieViewOutline.IOutline = prepared.value;
  // Each read takes both numbers out before anything else writes them.
  const rolled: Float64Array = new Float64Array(2);

  /*
   * Preserve the base origin/normal plane while reading the prepared rotation
   * at a finite station.
   */
  function at(station: number): IAutoMovieLoftSectionFrame {
    const frame: IAutoMovieLoftSectionFrame = base.at(station);
    if (station <= from) return frame;
    let rotation: number = angle;
    if (station < to) {
      const result: IAutoMovieResult<number, IAutoMovieGeometryError, null> = AutoMovieGeometryViewOutlineRead.value(
        source,
        station,
      );
      if (!result.success)
        throw new Error(`material roll source: ${readGeometryFailureReason(result)}`);
      rotation = result.value;
    }
    writeSineCosine(rotation, rolled, 0);
    const s: number = rolled[0]!;
    const c: number = rolled[1]!;
    return {
      origin: frame.origin,
      u: frame.u.map(
        (value: number, i: number): number => c * value + s * frame.v[i]!,
      ) as AutoMovieVector3Tuple,
      v: frame.v.map(
        (value: number, i: number): number => c * value - s * frame.u[i]!,
      ) as AutoMovieVector3Tuple,
    };
  }
  const value: IAutoMovieViewAxis.IAxis = {
    at,
    ...(base.jet === undefined
      ? {}
      : {
          jet: (
            station: number,
            parameter?: IAutoMovieConstructionOutlineParameter,
          ): IAutoMovieViewAxisJet.IJet | null => {
            const frame: IAutoMovieViewAxisJet.IJet | null = base.jet!(
              station,
              parameter,
            );
            if (frame === null) return null;
            const result: IAutoMovieResult<IAutoMovieViewOutline.IReading, IAutoMovieGeometryError, null> =
              AutoMovieGeometryViewOutlineRead.at(
                source,
                Math.min(to, Math.max(from, station)),
              );
            if (!result.success)
              throw new Error(`material roll source: ${readGeometryFailureReason(result)}`);
            const reading: IAutoMovieViewOutline.IReading = result.value;
            if (reading.stationJet === null) return null;
            const inverse: [number, number] | null =
              AutoMovieGeometryViewParameter.inverseJet(parameter, station);
            if (inverse === null) return null;
            const active: boolean = station > from && station < to;
            const rate: number = active
              ? reading.stationJet[0] * inverse[0]
              : 0;
            const curvature: number = active
              ? reading.stationJet[1] * inverse[0] * inverse[0] +
                reading.stationJet[0] * inverse[1]
              : 0;
            const rotation: number =
              station <= from ? 0 : station >= to ? angle : reading.value;
            writeSineCosine(rotation, rolled, 0);
            const s: number = rolled[0]!;
            const c: number = rolled[1]!;
            const value: IAutoMovieLoftSectionFrame =
              station <= from
                ? frame.value
                : {
                    origin: frame.value.origin,
                    u: frame.value.u.map(
                      (component: number, k: number): number =>
                        c * component + s * frame.value.v[k]!,
                    ) as AutoMovieVector3Tuple,
                    v: frame.value.v.map(
                      (component: number, k: number): number =>
                        c * component - s * frame.value.u[k]!,
                    ) as AutoMovieVector3Tuple,
                  };
            const first: IAutoMovieLoftSectionFrame = {
              origin: [...frame.first.origin],
              u: [0, 0, 0],
              v: [0, 0, 0],
            };
            const second: IAutoMovieLoftSectionFrame = {
              origin: [...frame.second.origin],
              u: [0, 0, 0],
              v: [0, 0, 0],
            };

            // Differentiate uR=c*u+s*v and vR=c*v-s*u using the same scalar roll.
            for (let k: number = 0; k < 3; k++) {
              const du: number = c * frame.first.u[k]! + s * frame.first.v[k]!;
              const dv: number = c * frame.first.v[k]! - s * frame.first.u[k]!;
              first.u[k] = du + rate * value.v[k]!;
              first.v[k] = dv - rate * value.u[k]!;
              second.u[k] =
                c * frame.second.u[k]! +
                s * frame.second.v[k]! +
                2 * rate * dv +
                curvature * value.v[k]! -
                rate * rate * value.u[k]!;
              second.v[k] =
                c * frame.second.v[k]! -
                s * frame.second.u[k]! -
                2 * rate * du -
                curvature * value.u[k]! -
                rate * rate * value.v[k]!;
            }
            return { value, first, second };
          },
        }),
  };
  return { success: true, value };
}
