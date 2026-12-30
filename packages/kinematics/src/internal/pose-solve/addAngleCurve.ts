import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieResolvedFrame, IAutoMovieVector3 } from "@automovie/interface";

import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { IMovedFrame } from "../statement-measuring/IMovedFrame";
import { moveFrameColumns } from "../statement-measuring/moveFrameColumns";
import type { IPoseProblem } from "./IPoseProblem";

const { add, cross, dot, length, scale, subtract } = AutoMovieGeometryVector3;

/**
 * Add the second derivatives of an angle between two axes along a pull.
 *
 * With `c` the cosine of a plain angle `t` and `s` its sine, the second change is
 * `-(c_ij + c t_i t_j) / s`. Across the way between the axes it is the cotangent of the angle,
 * so the edge of a narrow cone bends too sharply for a step that knows only its slope.
 * About an axis the angle is `atan2(S, C)`, whose sine and cosine are products of the second
 * axis with two directions that are rigid in the first frame.
 *
 * An axis along the aim of an aimed frame follows both of its ends. Any other axis counts as
 * rigid in its frame. No row is added where the angle has no derivative.
 *
 * @param pull Change of the cost for one radian, above 0 toward a smaller angle.
 * @reference [Pfeiffer, Escande, Gergondet and Kheddar 2023](https://arxiv.org/abs/2303.04428): equation 15, the load of a row times its second derivative.
 */
export function addAngleCurve(
  matrix: readonly Float64Array[],
  freedoms: readonly IPoseProblem.IFreedom[],
  scene: IMeasuringScene,
  { from, to, axisA, axisB, about }: Extract<IMeasureReader, { readonly type: "angle" }>,
  pull: number,
): void {
  // What cannot be placed was told with the rows of the pose.
  const placed = moveFrameColumns(scene, from);
  const second: IMovedDirection | null = moveAxis(scene, freedoms, to, axisB);
  if (!placed.success || second === null) return;
  const base: IMovedFrame = placed.value;
  const { rotateVector } = AutoMovieGeometryQuaternion;
  const first: IAutoMovieVector3 = rotateVector(base.at.rotation, axisA);
  const size: number = freedoms.length;
  /** The product of the second axis with a direction that is rigid in the first frame. */
  const project = (direction: IAutoMovieVector3): IMovedNumber => {
    const own: IMovedDirection = turnDirection(base, freedoms, direction);
    return {
      value: dot(own.value, second.value),
      by: Float64Array.from(freedoms, (_, one) =>
        dot(own.by[one]!, second.value) + dot(own.value, second.by[one]!)),
      twice: (one, other) =>
        dot(own.twice(one, other), second.value) +
        dot(own.by[one]!, second.by[other]!) +
        dot(own.by[other]!, second.by[one]!) +
        dot(own.value, second.twice(one, other)),
    };
  };

  let twice: (one: number, other: number) => number;
  if (about === null) {
    const sine: number = length(cross(first, second.value));
    if (sine < NO_ANGLE) return;
    const cosine: IMovedNumber = project(first);
    twice = (one, other) =>
      -(cosine.twice(one, other) +
        cosine.value * cosine.by[one]! * cosine.by[other]! / (sine * sine)) / sine;
  } else {
    const axis: IAutoMovieVector3 = rotateVector(base.at.rotation, about);
    const sine: IMovedNumber = project(cross(axis, first));
    const cosine: IMovedNumber = project(subtract(first, scale(axis, dot(axis, first))));
    const square: number = sine.value * sine.value + cosine.value * cosine.value;
    if (square < NO_ANGLE * NO_ANGLE) return;
    const turns = (one: number): number =>
      cosine.value * sine.by[one]! - sine.value * cosine.by[one]!;
    const grows = (one: number): number =>
      sine.value * sine.by[one]! + cosine.value * cosine.by[one]!;
    twice = (one, other) =>
      (cosine.value * sine.twice(one, other) - sine.value * cosine.twice(one, other)) / square -
      (turns(one) * grows(other) + turns(other) * grows(one)) / (square * square);
  }
  for (let one: number = 0; one < size; ++one)
    for (let other: number = one; other < size; ++other) {
      const bend: number = pull * twice(one, other);
      if (bend === 0) continue;
      matrix[one]![other] = matrix[one]![other]! + bend;
      if (one !== other) matrix[other]![one] = matrix[other]![one]! + bend;
    }
}

/** A direction of the world with its changes by the unknowns, radians and metres. */
interface IMovedDirection {
  readonly value: IAutoMovieVector3;
  readonly by: readonly IAutoMovieVector3[];

  /** The change by two unknowns, of which the first one is not behind the second one. */
  readonly twice: (one: number, other: number) => IAutoMovieVector3;
}

/** A number with its changes by the unknowns. */
interface IMovedNumber {
  readonly value: number;
  readonly by: Float64Array;
  readonly twice: (one: number, other: number) => number;
}

/** Read three rows of the columns of a frame, for one radian or metre of each unknown. */
function readColumns(
  { columns }: IMovedFrame,
  freedoms: readonly IPoseProblem.IFreedom[],
  first: 0 | 3,
): readonly IAutoMovieVector3[] {
  const count: number = columns.length / 6;
  return freedoms.map(({ scale: unit }, unknown): IAutoMovieVector3 => ({
    x: columns[first * count + unknown]! * unit,
    y: columns[(first + 1) * count + unknown]! * unit,
    z: columns[(first + 2) * count + unknown]! * unit,
  }));
}

/** Follow a direction that is rigid in a frame. A turn carries the axis of each turn behind it. */
function turnDirection(
  frame: IMovedFrame,
  freedoms: readonly IPoseProblem.IFreedom[],
  value: IAutoMovieVector3,
): IMovedDirection {
  const spins: readonly IAutoMovieVector3[] = readColumns(frame, freedoms, 3);
  const by: readonly IAutoMovieVector3[] = spins.map((spin) => cross(spin, value));
  return { value, by, twice: (one, other) => cross(spins[one]!, by[other]!) };
}

/** Follow an axis of a frame, or `null` where the frame has no place or its aim no length. */
function moveAxis(
  scene: IMeasuringScene,
  freedoms: readonly IPoseProblem.IFreedom[],
  frame: IAutoMovieResolvedFrame,
  axis: IAutoMovieVector3,
): IMovedDirection | null {
  if (frame.type !== "derived" || frame.rule.type !== "aimed" || !isSame(frame.rule.axis, axis)) {
    const placed = moveFrameColumns(scene, frame);
    return placed.success
      ? turnDirection(
          placed.value,
          freedoms,
          AutoMovieGeometryQuaternion.rotateVector(placed.value.at.rotation, axis),
        )
      : null;
  }
  const [from, toward] = frame.of.map((one) => moveFrameColumns(scene, one));
  if (!from!.success || !toward!.success) return null;
  const way: IAutoMovieVector3 = subtract(toward!.value.at.position, from!.value.at.position);
  const far: number = length(way);
  if (far === 0) return null;
  const value: IAutoMovieVector3 = scale(way, 1 / far);
  const [begins, ends] = [from!.value, toward!.value].map((one) => ({
    shifts: readColumns(one, freedoms, 0),
    spins: readColumns(one, freedoms, 3),
  }));
  const shifts: readonly IAutoMovieVector3[] = freedoms.map((_, one) =>
    scale(subtract(ends!.shifts[one]!, begins!.shifts[one]!), 1 / far));
  /** Relative change of the length of the way. */
  const grows: Float64Array = Float64Array.from(shifts, (shift) => dot(value, shift));
  const square = (vector: IAutoMovieVector3): IAutoMovieVector3 =>
    subtract(vector, scale(value, dot(value, vector)));
  const by: readonly IAutoMovieVector3[] = shifts.map(square);
  return {
    value,
    by,
    twice: (one, other) => {
      const bends: IAutoMovieVector3 = scale(
        subtract(
          cross(ends!.spins[one]!, ends!.shifts[other]!),
          cross(begins!.spins[one]!, begins!.shifts[other]!),
        ),
        1 / far,
      );
      const turned: IAutoMovieVector3 = add(
        scale(by[one]!, grows[other]!),
        scale(by[other]!, grows[one]!),
      );
      return subtract(
        subtract(square(bends), turned),
        scale(value, dot(by[one]!, by[other]!)),
      );
    },
  };
}

function isSame(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z;
}

/** Sine of an angle, or length of an axis square to that of a signed one, below which it has no derivative. */
const NO_ANGLE: number = 1e-6;
