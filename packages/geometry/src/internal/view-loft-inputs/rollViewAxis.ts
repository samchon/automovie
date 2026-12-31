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
import { AutoMovieGeometryViewParameter } from "../../geometry/surface/AutoMovieGeometryViewParameter";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { readOutlinePolynomial } from "../curve/engineViewOutlineRead/readOutlinePolynomial";
import { valueAt } from "../curve/engineViewOutlineRead/valueAt";
import { composeCurvature } from "../curve/engineViewParameter/composeCurvature";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { ROLL_VIEW_AXIS_MINIMUM_RELATIVE_NORMAL } from "./ROLL_VIEW_AXIS_MINIMUM_RELATIVE_NORMAL";
import { findViewRollFaults } from "./findViewRollFaults";

/** Turn an axis's section planes about their normals until `u` faces a target at `to`. */
export function rollViewAxis(
  base: IAutoMovieViewAxis.IAxis,
  from: number,
  to: number,
  up: AutoMovieVector3Tuple,
): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
  const errors: IAutoMovieGeometryError[] = findViewRollFaults(from, to, up);
  if (errors.length !== 0) return { success: false, value: null, errors };
  const scale: number = Math.max(...up.map(Math.abs));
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
    return refuseGeometry("surface", `material roll target relative normal projection ${projection / targetNorm} must exceed ${ROLL_VIEW_AXIS_MINIMUM_RELATIVE_NORMAL} for direction conditioning`, {
      path: "$input.roll.up",
      value: up,
    });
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
        path: "$input.roll",
        reason: `material roll ${error.contract}: ${error.reason}`,
      })),
    };
  // The outline has no pole or parameter, so its coordinate is the station.
  const source: IAutoMovieViewOutline.IOutline = prepared.value;
  const settled: Float64Array = new Float64Array(2);
  writeSineCosine(angle, settled, 0);

  /** Sine and cosine of the roll past its start. */
  function rotationAt(station: number, rotation: number): readonly [number, number] {
    if (station >= to) return [settled[0]!, settled[1]!];
    const turning: Float64Array = new Float64Array(2);
    writeSineCosine(rotation, turning, 0);
    return [turning[0]!, turning[1]!];
  }

  /** Turn a pair of vectors in the section plane, as `u` and `v` turn. */
  function turn(
    { origin, u, v }: IAutoMovieLoftSectionFrame,
    [s, c]: readonly [number, number],
  ): IAutoMovieLoftSectionFrame {
    return {
      origin,
      u: u.map(
        (value: number, i: number): number => c * value + s * v[i]!,
      ) as AutoMovieVector3Tuple,
      v: v.map(
        (value: number, i: number): number => c * value - s * u[i]!,
      ) as AutoMovieVector3Tuple,
    };
  }

  function at(station: number): IAutoMovieLoftSectionFrame {
    const frame: IAutoMovieLoftSectionFrame = base.at(station);
    if (station <= from) return frame;
    const rotation: number =
      station >= to ? angle : valueAt(source, station, station);
    return turn(frame, rotationAt(station, rotation));
  }

  function jet(
    station: number,
    parameter?: IAutoMovieConstructionOutlineParameter,
  ): IAutoMovieViewAxisJet.IJet | null {
    const frame: IAutoMovieViewAxisJet.IJet | null = base.jet!(
      station,
      parameter,
    );
    if (frame === null || station <= from) return frame;
    let rotation: number = angle;
    let rate: number = 0;
    let curvature: number = 0;
    if (station < to) {
      const inverse: [number, number] | null =
        AutoMovieGeometryViewParameter.inverseJet(parameter, station);
      if (inverse === null) return null;
      const reading: [number, number, number] =
        readOutlinePolynomial(source, station);
      rotation = reading[0];
      rate = reading[1] * inverse[0];
      curvature = composeCurvature(reading[2], reading[1], inverse[0], inverse[1]);
      if (overflowsBinary64(rate) || overflowsBinary64(curvature)) return null;
    }
    const share: readonly [number, number] = rotationAt(station, rotation);
    const value: IAutoMovieLoftSectionFrame = turn(frame.value, share);
    const drift: IAutoMovieLoftSectionFrame = turn(frame.first, share);
    const bend: IAutoMovieLoftSectionFrame = turn(frame.second, share);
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
      first.u[k] = drift.u[k]! + rate * value.v[k]!;
      first.v[k] = drift.v[k]! - rate * value.u[k]!;
      second.u[k] =
        bend.u[k]! +
        2 * rate * drift.v[k]! +
        curvature * value.v[k]! -
        rate * rate * value.u[k]!;
      second.v[k] =
        bend.v[k]! -
        2 * rate * drift.u[k]! -
        curvature * value.u[k]! -
        rate * rate * value.v[k]!;
    }
    const unread: boolean = [first.u, first.v, second.u, second.v].some(
      (row) => row.some((component: number): boolean => overflowsBinary64(component)),
    );
    return unread ? null : { value, first, second };
  }

  /** Marks of the turned axis with the start and the end of the roll. */
  function marks(first: number, last: number, deviation: number): number[] {
    const own: readonly number[] = base.marks?.(first, last, deviation) ?? [];
    return [...new Set([...own, from, to])].sort((a, b) => a - b);
  }
  return {
    success: true,
    value: base.jet === undefined ? { at, marks } : { at, jet, marks },
  };
}
