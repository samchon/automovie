import { AutoMovieGeometryMath } from "@automovie/geometry";

type Vector = readonly [number, number, number];

/** Steps per unit of a direction cosine, so that a turn by a right angle keeps its zeros and ones. */
const GRID: number = AutoMovieGeometryMath.pow(2, 40);

/**
 * Read the motion that carries one set of points into another without bending or
 * stretching it, from three points far apart and then checked at every point.
 *
 * @returns Writes points under that motion, or `null` when no turn and shift
 *   does it.
 */
export function readRigidMotion(
  rest: ArrayLike<number>, posed: ArrayLike<number>,
): ((points: ArrayLike<number>, out: Float32Array | Float64Array) => void) | null {
  const at = (points: ArrayLike<number>, row: number): Vector => [
    points[3 * row]!,
    points[3 * row + 1]!,
    points[3 * row + 2]!,
  ];
  const farthest = (measure: (point: Vector) => number): number => {
    let [found, most]: [number, number] = [0, 0];
    for (let row: number = 0; 3 * row < rest.length; ++row) {
      const size: number = measure(at(rest, row));
      if (size > most) [found, most] = [row, size];
    }
    return found;
  };
  const origin: Vector = at(rest, 0);
  const second: number = farthest((point) => squared(less(point, origin)));
  const line: Vector = less(at(rest, second), origin);
  const third: number = farthest((point) =>
    squared(cross(less(point, origin), line)),
  );
  const frame = (
    points: ArrayLike<number>,
  ): readonly [Vector, Vector, Vector] | null => {
    const start: Vector = at(points, 0);
    const along: Vector = less(at(points, second), start);
    const off: Vector = cross(along, less(at(points, third), start));
    if (!(squared(along) > 0 && squared(off) > 0)) return null;
    const [first, last] = [unit(along), unit(off)];
    return [first, last, cross(last, first)];
  };
  const [from, to] = [frame(rest), frame(posed)];
  if (!from || !to) return null;
  const turn: Vector[] = ([0, 1, 2] as const).map((row): Vector => {
    const cosine = (column: 0 | 1 | 2): number => Math.round(
      GRID * (to[0][row] * from[0][column] + to[1][row] * from[1][column] + to[2][row] * from[2][column])) / GRID;
    return [cosine(0), cosine(1), cosine(2)];
  });
  const turned = (points: ArrayLike<number>, i: number, axis: number): number =>
    turn[axis]![0] * points[i]! +
      turn[axis]![1] * points[i +
      1]! +
      turn[axis]![2] * points[i +
      2]!;
  const shift: number[] = [0, 1, 2].map(
    (axis) => posed[axis]! - turned(rest, 0, axis),
  );
  for (let i: number = 0; i < rest.length; i += 3)
    for (let axis: number = 0; axis < 3; ++axis)
      if (
        !(Math.abs(turned(rest, i, axis) + shift[axis]! - posed[i + axis]!) <=
        RIGID)
      )
        return null;
  return (points, out) => {
    for (let i: number = 0; i < points.length; i += 3)
      for (let axis: number = 0; axis < 3; ++axis)
        out[i +
        axis] = turned(points, i, axis) + shift[axis]!;
  };
}

/** Greatest distance in metres between a point of one rigid piece and its place. */
const RIGID: number = 1e-10;

function less(a: Vector, b: Vector): Vector {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function squared([x, y, z]: Vector): number {
  return x * x + y * y + z * z;
}

function unit(way: Vector): Vector {
  const length: number = Math.sqrt(squared(way));
  return [way[0] / length, way[1] / length, way[2] / length];
}

function cross(a: Vector, b: Vector): Vector {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}
