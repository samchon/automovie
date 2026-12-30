import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IMeasureBounds } from "../motion-measuring/IMeasureBounds";
import { askRange } from "../statement-measuring/askRange";
import type { ISampled } from "./ISampled";
import type { ISampledRow } from "./ISampledRow";
import type { IStatementLook } from "./IStatementLook";
import { poseStatement } from "./poseStatement";
import { weighRows } from "./weighRows";

/**
 * Read a statement on the movement at one second, or say what is missing.
 *
 * What a statement means on a pose is asked of the one service that every solve and judge
 * asks. That service gives the rate of the bound that is nearer. Both bounds of a range are
 * compared here, so the rates of both are read from what is stated.
 */
export function sampleStatement(
  props: AutoMovieKinematicsBaseChecking.IProps,
  { number, wanted, bounds, rolled }: IStatementLook,
  second: number,
  side: AutoMovieCompilerSide,
  stood: ReturnType<typeof poseStatement> = poseStatement(
    props,
    number,
    second,
    side,
  ),
  measure: typeof AutoMovieKinematicsStatementMeasuring.measure = AutoMovieKinematicsStatementMeasuring.measure,
): ISampled | string {
  const { staging, schedule } = props;
  if (typeof stood === "string") return stood;
  const asked = wanted === null ? null : wanted(second, side, stood);
  if (typeof asked === "string") return asked;
  const round = rolled === null ? null : rolled(second, side);
  if (typeof round === "string") return round;
  const measured = measure({
    staging,
    statement: number,
    ...stood,
    second,
    side,
    seconds: schedule.seconds,
    ways: asked?.ways ?? [],
    moved: asked?.moved ?? [],
    rolled: round === null ? [] : [round],
    solids: null,
    bases: null,
    unknowns: [],
    tracks: props.tracks ?? [],
  });
  // Nothing is proven to hold of a statement of which a part was left out.
  const [stands] = measured.success
    ? (measured.warnings ?? [])
    : measured.errors;
  if (stands !== undefined) return stands.reason;

  const { rows, drift } = measured.value;
  const isTurn = (part: string | null): boolean => part !== null &&
    part.startsWith("turn");
  let follows: readonly number[] | null = null;
  if (asked !== null) {
    const left: readonly number[] = rows.filter(({ part }): boolean => isTurn(part)).map(
      ({ value }): number => value,
    );
    if (left.length >= 3) follows = leftRates(left, asked.spin);
  }
  let turns: number = 0;
  return weighRows(
    second,
    rows.map(({ rate, ...row }, index: number): ISampledRow => {
      const change: number | null = drift?.[index] ?? null;
      const own: IMeasureBounds | undefined = bounds.get(row.part);
      if (own !== undefined) {
        const { leastRate, mostRate } = askRange(own, second, side);
        return { ...row, change, leastRate, mostRate };
      }
      const moves: number = follows !== null && isTurn(row.part)
        ? follows[turns++]!
        : rate;
      return { ...row, change, leastRate: moves, mostRate: moves };
    }),
  );
}

/**
 * Tell how fast the turn that is left from a stated attitude changes when only that attitude
 * turns. It is behind the turn that is left, so the other Jacobian of the rotation vector
 * counts.
 */
function leftRates(
  left: readonly number[],
  spin: IAutoMovieVector3,
): readonly number[] {
  const [x, y, z] = left.map(
    (value: number): number => -value * AutoMovieGeometryMath.radians(1),
  );
  const matrix: Float64Array = new Float64Array(9);
  AutoMovieGeometryRotationVectorOperations.inverseLeftJacobian(
    x!,
    y!,
    z!,
    matrix,
    0,
  );
  return [0, 1, 2].map(
    (row: number): number => matrix[3 * row]! * spin.x + matrix[3 * row + 1]! * spin.y + matrix[3 * row + 2]! * spin.z,
  );
}
