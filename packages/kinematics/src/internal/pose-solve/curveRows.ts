import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { moveFrameColumns } from "../statement-measuring/moveFrameColumns";
import type { IAskedPlace } from "./IAskedPlace";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { addAngleCurve } from "./addAngleCurve";
import { placeOfAsk } from "./placeOfAsk";

/**
 * Tell how the pulls at places change with the turns of their chains, as rows that ask for no change.
 *
 * What a wish misses for good pulls at every turn of its chain, and so does a contact that keeps it from
 * being met. Near the stretched pose such a pull changes with the turns more than the slopes do, so a
 * step from the slopes alone goes far beyond the pose and back. Beside the rows of the rank that misses,
 * the square of these rows is that change, so the step ends where the pulls hold each other.
 *
 * At a place beyond reach, what stays pulls along the way to it. The rest of its miss goes with the steps,
 * and counted as a pull it would bend the end of a long chain aside.
 *
 * A turn carries along everything that hangs behind it, so the second derivative of a place by two
 * unknowns is the turn of the first one across the way that the second one gives. The frame in whose axes the
 * place counts can hang on a chain too. The point of it that lies at the place is pulled back by as much, and
 * bends as the other one does. An unknown that moves both of them has no such row, and neither has a way of the
 * unknowns along which the pull drives on instead of holding.
 *
 * @param pulls The pull of each row in its tolerances: above 0 toward a smaller value.
 * @reference [Pfeiffer, Escande, Gergondet and Kheddar 2023](https://arxiv.org/abs/2303.04428): equation 15, the residuals of a rank and the loads of all stronger ones times the second derivatives of their rows, beside the square of the slopes.
 * @reference [Pinocchio](https://github.com/stack-of-tasks/pinocchio): second derivatives of a place from the columns of its Jacobian.
 *
 * @returns Shares of the unknowns, radians and metres, in tolerances. They count with weight 1.
 */
export function curveRows(
  { freedoms, beyond }: Pick<IPoseProblem, "freedoms" | "beyond">,
  { scene }: Pick<IPoseState, "scene">,
  pulls: Iterable<readonly [IPoseRow, number]>,
): readonly Float64Array[] {
  const size: number = freedoms.length;
  const { dot, scale, subtract } = AutoMovieGeometryVector3;
  const pulled: Map<StatementAsk, IPulledPlace> = new Map();
  const matrix: Float64Array[] = [];
  const open = (): void => {
    while (matrix.length < size) matrix.push(new Float64Array(size));
  };
  for (const [{ ask, statement, part, tolerance }, pull] of pulls) {
    if (ask === undefined || pull === 0) continue;
    if (ask.type === "measure" && ask.reader.type === "angle") {
      open();
      addAngleCurve(matrix, freedoms, scene, ask.reader, pull * DEGREE / tolerance);
      continue;
    }
    const placed: IAskedPlace | null = pulled.get(ask)?.placed ??
      placeOfAsk(ask);
    const way = placed?.parts.find((one) => one === part);
    if (placed === null || way === undefined) continue;
    const at: IPulledPlace = pulled.get(ask) ??
      { placed, statement, pull: { x: 0, y: 0, z: 0 } };
    pulled.set(ask, {
      ...at,
      pull: { ...at.pull, [way]: at.pull[way] + pull / tolerance },
    });
  }
  for (const { placed, statement, pull } of pulled.values()) {
    // What cannot be placed was told with the rows of the pose.
    const [from, to] = [
      moveFrameColumns(scene, placed.a),
      moveFrameColumns(scene, placed.b),
    ];
    if (!from.success || !to.success) continue;
    const whole: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      from.value.at.rotation,
      pull,
    );
    const toward: IAutoMovieVector3 | null = beyond?.get(statement) ?? null;
    open();
    const own: IAutoMovieVector3 = toward === null
      ? whole
      : scale(toward, dot(whole, toward) / dot(toward, toward));
    addCurve(matrix, freedoms, from.value.columns, to.value.columns, own);
    const way: IAutoMovieVector3 = subtract(
      to.value.at.position,
      from.value.at.position,
    );
    addCurve(
      matrix,
      freedoms,
      to.value.columns,
      movePoint(from.value.columns, size, way),
      scale(own, -1),
    );
  }
  return matrix.length === 0 ? [] : factorCurve(matrix);
}

/** One place with all that pulls at it. */
interface IPulledPlace {
  readonly placed: IAskedPlace;

  /** Number of the statement that asks for it, or -1. */
  readonly statement: number;

  /** In the axes of the frame in which the place counts. */
  readonly pull: IAutoMovieVector3;
}

/** The columns of a frame for the point that lies at an offset from it, which has the axes of the world. */
function movePoint(
  columns: Float64Array,
  size: number,
  { x, y, z }: IAutoMovieVector3,
): Float64Array {
  const count: number = size + 1;
  const moved: Float64Array = columns.slice();
  for (let unknown: number = 0; unknown < size; ++unknown) {
    const [u, v, w] = [
      columns[3 * count + unknown]!,
      columns[4 * count + unknown]!,
      columns[5 * count + unknown]!,
    ];
    moved[unknown] = moved[unknown]! + v * z - w * y;
    moved[count + unknown] = moved[count + unknown]! + w * x - u * z;
    moved[2 * count + unknown] = moved[2 * count + unknown]! + u * y - v * x;
  }
  return moved;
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
  const chain: readonly number[] = [...freedoms.keys()].filter(
    (unknown) => moves(b, unknown) && !moves(a, unknown),
  );
  for (const [place, one] of chain.entries()) {
    const [u, v, w] = [read(b, 3, one), read(b, 4, one), read(b, 5, one)];
    const [x, y, z] = [
      pull.y * w - pull.z * v,
      pull.z * u - pull.x * w,
      pull.x * v - pull.y * u,
    ];
    if (x === 0 && y === 0 && z === 0) continue;
    for (const other of chain.slice(place)) {
      const bend: number = x * read(b, 0, other) +
        y * read(b, 1, other) +
        z * read(b, 2, other);
      matrix[one]![other] = matrix[one]![other]! + bend;
      if (one !== other) matrix[other]![one] = matrix[other]![one]! + bend;
    }
  }
}

/**
 * Rows whose square is the part of the curve that holds, over all unknowns.
 *
 * A pull holds along some ways and drives on along others. Taken out unknown by unknown, a way that hardly holds
 * would get a row as long as what drives on beside it, and the step could not go along it any more.
 *
 * @reference [Higham 1988](https://doi.org/10.1016/0024-3795(88)90223-6): the nearest positive semidefinite matrix keeps the values above 0 with their ways.
 */
function factorCurve(matrix: readonly Float64Array[]): readonly Float64Array[] {
  const size: number = matrix.length;
  const bent: readonly number[] = [...matrix.keys()].filter((unknown) =>
    matrix[unknown]!.some((bend) => bend !== 0),
  );
  if (bent.length === 0) return [];
  // Shifted by a bound of its own values, the curve has singular values that are those plus the shift.
  const shift: number = bent.reduce(
    (most: number, unknown): number =>
      Math.max(
        most,
        matrix[unknown]!.reduce(
          (sum: number, bend): number => sum + Math.abs(bend),
          0,
        ),
      ),
    0,
  );
  const { singularValues, rightColumns } = AutoMovieGeometryMath.decomposeSingularMatrix(
    bent.map((one) =>
      bent.map((other) => matrix[one]![other]! + (one === other ? shift : 0)),
    ),
    { maxEntries: bent.length * bent.length, maxSweeps: 64 },
  );
  return singularValues.flatMap((value, index): readonly Float64Array[] => {
    const holds: number = value - shift;
    if (holds <= SHORT * shift) return [];
    const row: Float64Array = new Float64Array(size);
    const root: number = Math.sqrt(holds);
    for (const [place, unknown] of bent.entries())
      row[unknown] = root * rightColumns[index]![place]!;
    return [row];
  });
}

const DEGREE: number = 180 / Math.PI;

/** Part of the greatest curve below which one holds nothing. Its row would be a thousandth as long. */
const SHORT: number = 1e-6;
