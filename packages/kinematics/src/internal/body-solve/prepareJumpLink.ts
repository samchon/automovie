import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { BodyRow } from "./BodyRow";
import type { IBodySource } from "./IBodySource";
import { turnRate } from "./turnRate";
import { turnRateRows } from "./turnRateRows";
import { turnVector } from "./turnVector";

/** Metres and degrees by which each variable may differ over a jump, too little for film to show. */
const APART = { metres: Film.FILM_REFINEMENT, degrees: Film.FILM_REFINEMENT_ANGLE } as const;
const AXES: readonly Vector[] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];

/**
 * Prepare the rows that let a body pass a jump of its reference without jumping
 * itself.
 *
 * The change after the jump has to show the pose that the change before it
 * shows. It does where it is the change before the jump followed by the jump,
 * which adds clinical angles and composes turns.
 *
 * @param jump The change that takes the reference after the jump to the one before it.
 * @param weight The weight of what still differs.
 */
export function prepareJumpLink(body: Solve.IArticulatedBody, jump: Float64Array, weight: number) {
  const { count, scales, turns } = body;
  const width: number = 2 * count;
  const kinds: Uint8Array = new Uint8Array(3 * count).fill(Solve.ConstrainedRow.atMost).fill(Solve.ConstrainedRow.preferred, 0, count);
  const values: Float64Array = new Float64Array(3 * count);
  const slopes: Float64Array = new Float64Array(3 * count * width);
  // How much of a row's scale one unit of each variable and the difference left to it are.
  const units: Float64Array = scales.map((scale, i) => scale * (i < 3 ? BodyRow.metre : BodyRow.degree));
  const bands: Float64Array = scales.map((_, i) => i < 3 ? BodyRow.metre * APART.metres : BodyRow.degree * APART.degrees);
  for (let i: number = 0; i < count; ++i) {
    put(i, count + i, 1);
    put(i, i, -1);
  }
  const jumped = turns.map((at) => Q.fromAxisAngleVector(vector(jump, at, at)));

  function vector(from: Float64Array, start: number, at: number): Vector {
    const unit: number = scales[at]! * Q.DEG2RAD;
    return { x: from[start]! * unit, y: from[start + 1]! * unit, z: from[start + 2]! * unit };
  }
  function put(variable: number, column: number, rate: number): void {
    slopes[variable * width + column] = weight * rate;
    slopes[(count + variable) * width + column] = units[variable]! * rate;
    slopes[(width + variable) * width + column] = -units[variable]! * rate;
  }
  /** The turn before each jump and the same with the jump in it, at the changes read last. */
  let composed: { own: Vector; whole: Vector }[] = [];
  /** Fill the values at the changes before and after the jump. */
  function read(point: Float64Array, before: number, after: number): void {
    const met: Float64Array = jump.map((value, i) => point[before + i]! + value);
    composed = turns.map((at, i) => {
      const own: Vector = vector(point, before + at, at);
      const whole: Vector = turnVector(Q.identity(), Q.multiply(Q.fromAxisAngleVector(own), jumped[i]!));
      const unit: number = scales[at]! * Q.DEG2RAD;
      met[at] = whole.x / unit; met[at + 1] = whole.y / unit; met[at + 2] = whole.z / unit;
      return { own, whole };
    });
    for (let i: number = 0; i < count; ++i) {
      const apart: number = point[after + i]! - met[i]!;
      values[i] = weight * apart;
      values[count + i] = units[i]! * apart - bands[i]!;
      values[width + i] = -units[i]! * apart - bands[i]!;
    }
  }
  /** Fill the slopes at the changes read last. */
  function slope(): void {
    for (const [i, { own, whole }] of composed.entries()) {
      const at: number = turns[i]!;
      const rows = turnRateRows(whole);
      for (const [column, axis] of AXES.entries()) {
        const rate: Vector = turnRate(own, axis);
        for (const [row, { x, y, z }] of rows.entries()) put(at + row, at + column, -(x * rate.x + y * rate.y + z * rate.z));
      }
    }
  }
  return { group: { kinds, values, slopes }, read, slope,
    /** What one unit of a row that bounds the difference is. */
    unit: (row: number): IBodySource.IUnit =>
      row % count < 3 ? { amount: 1 / BodyRow.metre, unit: "m" } : { amount: 1 / BodyRow.degree, unit: "deg" } };
}
