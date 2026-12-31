import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { measureHumanTapeChange } from "./measureHumanTapeChange";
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
  /** Change in the plane per unit of the caller's parameter. */
  export interface IMotion {
    readonly normal: AutoMovieVector3Tuple;
    readonly point?: AutoMovieVector3Tuple;
    slope?: number;
  }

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
    missing?: (turn: number) => void, motion?: IMotion) => number | null {
    const count = Math.max(2, Math.ceil((high - low) / step));
    const middle = Math.floor(count / 2);
    const rows: (AutoMovieVector3Tuple[] | undefined)[] = [];
    const sample = (i: number, turn: number): AutoMovieVector3Tuple => {
      const k = i + middle;
      rows[k] ??= new Array<AutoMovieVector3Tuple>(TURNS);
      const row = rows[k];
      const place = k === count ? high : low + k * (high - low) / count;
      row[turn] ??= at(place, 360 * turn / TURNS);
      const point = row[turn];
      return point;
    };
    return (plane, missing, motion) => cut(sample, -middle, count - middle, plane, missing, motion);
  }
}

function cut(
  sample: (row: number, turn: number) => AutoMovieVector3Tuple,
  low: number,
  high: number,
  plane: { readonly point: AutoMovieVector3Tuple; readonly normal: AutoMovieVector3Tuple },
  missing?: (turn: number) => void,
  motion?: tapeHumanPlane.IMotion,
): number | null {
  const { point: origin, normal: along } = plane;
  const across: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(
    AutoMovieGeometrySolidVector.cross(along, Math.abs(along[0]) < 0.5 ? [1, 0, 0] : [0, 1, 0]),
  )!;
  const other: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(along, across);
  const read = (i: number, turn: number): IPoint => {
    const p = sample(i, turn);
    const dx = p[0] - origin[0];
    const dy = p[1] - origin[1];
    const dz = p[2] - origin[2];
    return {
      ahead: dx * along[0] + dy * along[1] + dz * along[2],
      x: dx * across[0] + dy * across[1] + dz * across[2],
      y: dx * other[0] + dy * other[1] + dz * other[2],
    };
  };
  // Walk out from the middle section in both directions. Finish each
  // bearing at its first crossing, keeping the two successive points
  // that can still belong to its three-point parabola.
  let points = new Array<[number, number]>(TURNS);
  let rates = motion ? new Array<[number, number]>(TURNS) : undefined;
  if (motion) delete motion.slope;
  const nx = motion ? AutoMovieGeometrySolidVector.dot(motion.normal, across) : 0;
  const ny = motion ? AutoMovieGeometrySolidVector.dot(motion.normal, other) : 0;
  const originRate = motion?.point ? AutoMovieGeometrySolidVector.dot(motion.point, along) : 0;
  const meet = (turn: number, a: IPoint, b: IPoint, c: IPoint, side: number): void => {
    const tangent = rates ? { ahead: 0, x: 0, y: 0 } : undefined;
    const point = cross(a, b, c, side, tangent);
    points[turn] = point;
    if (!rates || !tangent) return;
    // Differentiate n·(P(t)−O)=0 on this same three-section cut.
    // Frame rotation and translation within the plane cancel in the
    // perimeter. A grazing ray does not supply an angular derivative.
    if (!(Math.abs(tangent.ahead) > 1e-10)) {
      rates = undefined;
      return;
    }
    const dt = (originRate - nx * point[0] - ny * point[1]) / tangent.ahead;
    rates[turn] = [dt * tangent.x, dt * tangent.y];
  };
  const exact = (turn: number, row: number, point: IPoint) => {
    if (rates && row > low && row < high) meet(turn, read(row - 1, turn), point, read(row + 1, turn), 1);
    else {
      rates = undefined;
      points[turn] = [point.x, point.y];
    }
  };
  const down: IRay[] = [];
  const up: IRay[] = [];
  for (let turn = 0; turn < TURNS; ++turn) {
    const point = read(0, turn);
    if (point.ahead === 0) exact(turn, 0, point);
    else (point.ahead > 0 ? down : up).push({ turn, point, crossed: false });
  }
  let gap = TURNS;
  const walk = (rays: IRay[], step: number, end: number): void => {
    const adjacent: IRay[] = [];
    for (let i = step; rays.length && (step < 0 ? i >= end : i <= end); i += step) {
      let active = 0;
      for (const ray of rays) {
        const { turn, point, prior } = ray;
        const next = read(i, turn);
        if (ray.crossed) {
          if (step > 0) meet(turn, prior!, point, next, -1);
          else meet(turn, next, point, prior!, 1);
          continue;
        }
        if (next.ahead === 0) {
          exact(turn, i, next);
          continue;
        }
        if ((next.ahead > 0) !== (step < 0)) {
          if (i === end || Math.abs(next.ahead) >= Math.abs(point.ahead)) {
            if (!prior) {
              // Batch the opposite samples so the section is built once.
              ray.prior = next;
              adjacent.push(ray);
            } else if (step > 0) meet(turn, prior, point, next, 1);
            else meet(turn, next, point, prior, -1);
            continue;
          }
          ray.crossed = true;
        }
        ray.prior = point;
        ray.point = next;
        rays[active++] = ray;
      }
      rays.length = active;
    }
    if (rays.length) gap = Math.min(gap, rays[0]!.turn);
    for (const { turn, point, prior } of adjacent) {
      const opposite = read(-step, turn);
      if (step > 0) meet(turn, opposite, point, prior!, 1);
      else meet(turn, prior!, point, opposite, -1);
    }
  };
  walk(down, -1, low);
  walk(up, 1, high);
  // Preserve the first absent bearing in tape order across both walks.
  if (gap < TURNS) {
    missing?.(360 * gap / TURNS);
    return null;
  }
  for (let i = 0; i < HALVES; ++i) {
    points = refine(points);
    if (rates) rates = refine(rates);
  }
  if (motion && rates) {
    const change = measureHumanTapeChange(points.map(([x, y], i) => [x, y, rates![i]![0], rates![i]![1]]));
    if (Number.isFinite(change.slope)) motion.slope = change.slope;
    return change.length;
  }
  return tapeHumanPoints(points);
}
/** Directions round the limb. */
const TURNS: number = 36;
/** The skin bends between two directions. Halved this often by the cubic through its neighbours, the chords lose 0.03 mm of a neck. */
const HALVES: number = 2;

/** Number of sections after which a direction has no skin in the plane. */
const REACH: number = 12;

/** The same linear subdivision acts on positions and rates. */
function refine(points: [number, number][]): [number, number][] {
  const finer = new Array<[number, number]>(2 * points.length);
  for (let k = 0; k < points.length; ++k) {
    finer[2 * k] = points[k]!;
    finer[2 * k + 1] = halve(points, k);
  }
  return finer;
}

/** Middle between a point of a closed row and the next one, on the cubic through both and their neighbours. */
function halve(row: readonly [number, number][], k: number): [number, number] {
  const n = row.length;
  const a = row[(k + n - 1) % n]!;
  const b = row[k]!;
  const c = row[(k + 1) % n]!;
  const d = row[(k + 2) % n]!;
  return [
    (9 * (b[0] + c[0]) - a[0] - d[0]) / 16,
    (9 * (b[1] + c[1]) - a[1] - d[1]) / 16,
  ];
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
  tangent?: { ahead: number; x: number; y: number },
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
  const x = line((p) => p.x), y = line((p) => p.y);
  if (tangent) {
    tangent.ahead = slope + 2 * way * bend;
    tangent.x = x[1] + 2 * way * x[2];
    tangent.y = y[1] + 2 * way * y[2];
  }
  return [at(x), at(y)];
}

/** A crossing may need one last sample past the nearer endpoint. */
interface IRay {
  readonly turn: number;
  point: IPoint;
  prior?: IPoint;
  crossed: boolean;
}

/** Skin from the point of the plane: along its normal, and two ways across it. */
interface IPoint {
  readonly ahead: number;
  readonly x: number;
  readonly y: number;
}
