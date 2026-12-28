import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { tapeHumanPoints } from "./tapeHumanPoints";

/**
 * Tape round a tube in a plane, in millimetres.
 *
 * The sections of a tube need not lie in the plane. In each direction the skin crosses it between two sections, on the
 * parabola through these and the next one.
 *
 * @param plane A point of it, and its unit normal along the tube.
 * @param place Place from which the skin in the plane is looked for.
 * @param step Way between two sections, in bones.
 * @param missing Receives the first direction without a bracket, in degrees.
 */
export function tapeHumanPlane(
  { at }: Pick<IHumanLimbTube, "at">, plane: { readonly point: AutoMovieVector3Tuple; readonly normal: AutoMovieVector3Tuple }, place: number, step: number,
  missing?: (turn: number) => void,
): number | null {
  return cut((i, turn) => at(place + i * step, 360 * turn / TURNS), -REACH, REACH, plane, missing);
}

export namespace tapeHumanPlane {
  /**
   * Cut several planes through the same interval of a neck. The
   * throat and the nape can be more than twelve steps from the
   * intersection with the bones. Anchor the grid to the anatomical
   * ends instead and share only the sections actually reached.
   */
  export function over(
    { at }: Pick<IHumanLimbTube, "at">,
    low: number,
    high: number,
    step: number,
  ): (plane: { readonly point: AutoMovieVector3Tuple; readonly normal: AutoMovieVector3Tuple },
    missing?: (turn: number) => void) => number | null {
    const count = Math.max(2, Math.ceil((high - low) / step));
    const middle = Math.floor(count / 2);
    const rows = new Map<number, readonly AutoMovieVector3Tuple[]>();
    const sample = (i: number, turn: number): AutoMovieVector3Tuple => {
      let row = rows.get(i);
      if (!row) {
        const k = i + middle;
        const place = k === count ? high : low + k * (high - low) / count;
        row = Array.from({ length: TURNS }, (_, j) => at(place, 360 * j / TURNS));
        rows.set(i, row);
      }
      return row[turn]!;
    };
    return (plane, missing) => cut(sample, -middle, count - middle, plane, missing);
  }
}

function cut(
  sample: (row: number, turn: number) => AutoMovieVector3Tuple,
  low: number,
  high: number,
  plane: { readonly point: AutoMovieVector3Tuple; readonly normal: AutoMovieVector3Tuple },
  missing?: (turn: number) => void,
): number | null {
  const { point: origin, normal: along } = plane;
  const across: AutoMovieVector3Tuple = V.unit(
    V.cross(along, Math.abs(along[0]) < 0.5 ? [1, 0, 0] : [0, 1, 0]),
  )!;
  const other: AutoMovieVector3Tuple = V.cross(along, across);
  // Each section reads all its directions at once, because the lines of a tube are read once for a place.
  const rows: Map<number, readonly IPoint[]> = new Map();
  const read = (i: number, turn: number): IPoint => {
    let row: readonly IPoint[] | undefined = rows.get(i);
    if (!row) {
      row = Array.from({ length: TURNS }, (_, one): IPoint => {
        const off: AutoMovieVector3Tuple = V.sub(sample(i, one), origin);
        return { ahead: V.dot(off, along), x: V.dot(off, across), y: V.dot(off, other) };
      });
      rows.set(i, row);
    }
    return row[turn]!;
  };
  let points: [number, number][] = [];
  for (let turn: number = 0; turn < TURNS; ++turn) {
    let i: number = 0;
    let current: IPoint = read(i, turn);
    const back: boolean = current.ahead > 0;
    while (
      (back ? i > low : i < high) &&
      current.ahead !== 0 &&
      (current.ahead >
      0) === back
    ) {
      i += back ? -1 : 1;
      current = read(i, turn);
    }
    if (current.ahead === 0) {
      points.push([current.x, current.y]);
      continue;
    }
    if ((current.ahead > 0) === back) {
      missing?.(360 * turn / TURNS);
      return null;
    }
    const before: number = back ? i + 1 : i - 1;
    // At the last row the third sample has to be on the inner side.
    const middle: number = i > low && i < high && Math.abs(current.ahead) < Math.abs(read(before, turn).ahead)
      ? i
      : before;
    points.push(
      cross(
        read(middle - 1, turn),
        read(middle, turn),
        read(middle + 1, turn),
        middle === i ? before - i : i - before,
      ),
    );
  }
  for (let i: number = 0; i < HALVES; ++i)
    points = points.flatMap((point, k) => [point, halve(points, k)]);
  return tapeHumanPoints(points);
}
/** Directions round the limb. */
const TURNS: number = 36;
/** The skin bends between two directions. Halved this often by the cubic through its neighbours, the chords lose 0.03 mm of a neck. */
const HALVES: number = 2;

/** Number of sections after which a direction has no skin in the plane. */
const REACH: number = 12;

/** Middle between a point of a closed row and the next one, on the cubic through both and their neighbours. */
function halve(row: readonly [number, number][], k: number): [number, number] {
  const [a, b, c, d]: readonly [number, number][] = [-1, 0, 1, 2].map(
    (off) => row[(k + off + row.length) % row.length]!,
  );
  const between = (axis: 0 | 1): number => (9 * (b![axis] +
    c![axis]) -
    a![axis] -
    d![axis]) /
    16;
  return [between(0), between(1)];
}

/**
 * Point on the plane of the parabola through three sections, between the middle one and the one on a side of it.
 * The parabola runs over the sections, since those on the inside of a bend lie as good as on each other along the bone.
 */
function cross(
  a: IPoint,
  b: IPoint,
  c: IPoint,
  side: number,
): [number, number] {
  const line = (
    of: (point: IPoint) => number,
  ): readonly [number, number, number] =>
    [of(b), (of(c) - of(a)) / 2, (of(c) + of(a)) / 2 - of(b)];
  const [off, slope, bend]: readonly [number, number, number] = line(
    ({ ahead }) => ahead,
  );
  const both: number = slope +
    (slope < 0 ? -1 : 1) * Math.sqrt(Math.max(0, slope * slope - 4 * bend * off));
  const near: number = off === 0 ? 0 : -2 * off / both;
  const way: number = near * side >= 0 && near * side <= 1
    ? near
    : Math.max(-1, Math.min(1, -both / (2 * bend)));
  const at = (
    [value, first, second]: readonly [number, number, number],
  ): number => value +
    way * (first +
    way * second);
  return [at(line(({ x }) => x)), at(line(({ y }) => y))];
}

/** Skin from the point of the plane: along its normal, and two ways across it. */
interface IPoint {
  readonly ahead: number;
  readonly x: number;
  readonly y: number;
}
