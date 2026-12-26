import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { moveFrameColumns } from "../statement-measuring/moveFrameColumns";
import type { IAskedPlace } from "./IAskedPlace";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { placeOfAsk } from "./placeOfAsk";
import { rowError } from "./rowError";

/**
 * Tell how the misses of the places beyond reach curve, as rows that ask for no change.
 *
 * What a wish misses for good pulls at every turn of its chain. Near the stretched pose that pull
 * changes with the turns more than the slopes do, so a step from the slopes alone goes far beyond the
 * pose and back. Beside the rows of its rank the square of these rows is that change, so the step ends
 * where the pull does.
 *
 * What stays pulls along the way to the wanted place. The rest of a miss goes with the steps, and counted
 * as a pull it would bend the end of a long chain aside.
 *
 * A turn carries along everything that hangs behind it, so the second derivative of a place by two
 * unknowns is the turn of the first one across the way that the second one gives. An unknown that also
 * moves the frame in whose axes the place counts has no such row, and neither has one whose turn the
 * pull drives on instead of holding it.
 *
 * @reference [Pfeiffer, Escande, Gergondet and Kheddar 2023](https://arxiv.org/abs/2303.04428): the residuals of a rank times the second derivatives of its rows, beside the square of the slopes.
 * @reference [Pinocchio](https://github.com/stack-of-tasks/pinocchio): second derivatives of a place from the columns of its Jacobian.
 *
 * @returns Shares of the unknowns, radians and metres, in tolerances. They count with weight 1.
 */
export function curveRows(
  { ground, freedoms, beyond }: IPoseProblem,
  { scene, rows }: IPoseState,
  rank: number,
): readonly Float64Array[] {
  const size: number = freedoms.length;
  const { dot, scale } = AutoMovieGeometryVector3;
  const matrix: Float64Array[] = [];
  for (const [statement, toward] of beyond ?? []) {
    const placed: IAskedPlace | null = placeOfAsk(ground.asks.get(statement)![0]!);
    if (placed === null) continue;
    const own: readonly IPoseRow[] = rows[rank]!.filter((row) =>
      row.statement === statement && row.pair < 0 && placed.parts.some((part) => part === row.part) && rowError(row) !== 0,
    );
    if (own.length === 0) continue;
    // What cannot be placed was told with the rows of the pose.
    const [from, to] = [moveFrameColumns(scene, placed.a), moveFrameColumns(scene, placed.b)];
    if (!from.success || !to.success) continue;
    const pull = { x: 0, y: 0, z: 0 };
    for (const row of own) {
      const part = row.part as "x" | "y" | "z";
      pull[part] = pull[part] + (row.weight * rowError(row)) / row.tolerance;
    }
    const whole: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(from.value.at.rotation, pull);
    while (matrix.length < size) matrix.push(new Float64Array(size));
    addCurve(
      matrix, freedoms, from.value.columns, to.value.columns,
      toward === null ? whole : scale(toward, dot(whole, toward) / dot(toward, toward)),
    );
  }
  return matrix.length === 0 ? [] : factorCurve(matrix);
}

/** Add the second derivatives of the place of `b` along a pull, which has the axes of the world. */
function addCurve(
  matrix: readonly Float64Array[],
  freedoms: readonly IPoseProblem.IFreedom[],
  a: Float64Array,
  b: Float64Array,
  pull: IAutoMovieVector3,
): void {
  const size: number = freedoms.length;
  const read = (columns: Float64Array, row: number, unknown: number): number =>
    columns[(size + 1) * row + unknown]! * freedoms[unknown]!.scale;
  const moves = (columns: Float64Array, unknown: number): boolean =>
    [0, 1, 2, 3, 4, 5].some((row) => read(columns, row, unknown) !== 0);
  // The unknowns of a body stand in the order of its links, so on one chain each comes before those that it carries.
  const chain: readonly number[] = [...freedoms.keys()].filter((unknown) => moves(b, unknown) && !moves(a, unknown));
  for (const [place, one] of chain.entries()) {
    const [u, v, w] = [read(b, 3, one), read(b, 4, one), read(b, 5, one)];
    const [x, y, z] = [pull.y * w - pull.z * v, pull.z * u - pull.x * w, pull.x * v - pull.y * u];
    if (x === 0 && y === 0 && z === 0) continue;
    for (const other of chain.slice(place)) {
      const bend: number = x * read(b, 0, other) + y * read(b, 1, other) + z * read(b, 2, other);
      matrix[one]![other] = matrix[one]![other]! + bend;
      if (one !== other) matrix[other]![one] = matrix[other]![one]! + bend;
    }
  }
}

/** Rows whose square is the curve, over all unknowns that it holds. */
function factorCurve(matrix: readonly Float64Array[]): readonly Float64Array[] {
  const size: number = matrix.length;
  const least: number = SHORT * matrix.reduce((most: number, row, unknown): number => Math.max(most, row[unknown]!), 0);
  const factor: Float64Array[] = [];
  for (let unknown: number = 0; unknown < size; ++unknown) {
    const pivot: number = matrix[unknown]![unknown]!;
    if (pivot <= least) continue;
    const row: Float64Array = new Float64Array(size);
    const root: number = Math.sqrt(pivot);
    for (let other: number = unknown; other < size; ++other) row[other] = matrix[unknown]![other]! / root;
    for (let one: number = unknown + 1; one < size; ++one) {
      const share: number = row[one]!;
      if (share === 0) continue;
      const own: Float64Array = matrix[one]!;
      for (let other: number = one; other < size; ++other) own[other] = own[other]! - share * row[other]!;
    }
    factor.push(row);
  }
  return factor;
}

/** Part of the greatest curve below which one holds nothing. Its row would be a thousandth as long. */
const SHORT: number = 1e-6;
