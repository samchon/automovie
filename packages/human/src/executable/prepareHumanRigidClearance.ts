import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieMesh, IAutoMovieSignedMeshQueryHit } from "@automovie/interface";

/**
 * Prepare the clearance of a deforming skin from one closed rigid piece.
 *
 * The piece turns and slides as a whole, so the skin's vertices are carried back
 * into its rest place, where one signed query serves every pose. Three far
 * vertices of the piece give the way back.
 *
 * @param piece The rigid piece at rest.
 * @param rest The skin at rest in the same space, metres.
 * @param moved One for each vertex of the skin to read. A vertex that lies in the
 *   piece at rest is left out.
 * @returns The least signed distance of a posed skin in metres. The piece's posed
 *   positions follow the skin's, then the distance from which on nothing is asked.
 */
export function prepareHumanRigidClearance(
  piece: IAutoMovieMesh,
  rest: ArrayLike<number>,
  moved: Uint8Array,
): (posed: ArrayLike<number>, placed: ArrayLike<number>, end: number) => number {
  const query: (point: readonly number[]) => IAutoMovieSignedMeshQueryHit =
    AutoMovieGeometryMeshInspectionOperations.createSignedMeshQuery(piece);
  const count: number = piece.positions.length / 3;
  const low: number[] = [Infinity, Infinity, Infinity];
  const high: number[] = [-Infinity, -Infinity, -Infinity];
  for (let v: number = 0; v < count; ++v)
    for (let axis: number = 0; axis < 3; ++axis) {
      low[axis] = Math.min(low[axis]!, piece.positions[3 * v + axis]!);
      high[axis] = Math.max(high[axis]!, piece.positions[3 * v + axis]!);
    }
  /** The vertex with the greatest measure. */
  function farthest(measure: (v: number) => number): number {
    let best: number = 0;
    for (let v: number = 1; v < count; ++v) if (measure(v) > measure(best)) best = v;
    return best;
  }
  const from: AutoMovieVector3Tuple = at(piece.positions, 0);
  const a: number = farthest((v): number => Math.hypot(...minus(at(piece.positions, v), from)));
  const first: AutoMovieVector3Tuple = at(piece.positions, a);
  const b: number = farthest((v): number => Math.hypot(...minus(at(piece.positions, v), first)));
  const along: AutoMovieVector3Tuple = minus(at(piece.positions, b), first);
  const c: number = farthest((v): number => Math.hypot(...cross(minus(at(piece.positions, v), first), along)));
  const home: IFrame = frame(piece.positions, a, b, c);
  const outside: number[] = [];
  for (let v: number = 0; v < moved.length; ++v) {
    if (moved[v] !== 1) continue;
    const point: AutoMovieVector3Tuple = at(rest, v);
    if (gap(point) > 0 || query(point).signedDistance > 0) outside.push(v);
  }

  /** Distance to the piece's box, 0 inside it. */
  function gap(point: AutoMovieVector3Tuple): number {
    return Math.hypot(...point.map((value: number, axis: number): number =>
      Math.max(low[axis]! - value, 0, value - high[axis]!)));
  }
  return (posed: ArrayLike<number>, placed: ArrayLike<number>, end: number): number => {
    const now: IFrame = frame(placed, a, b, c);
    let least: number = end;
    for (const v of outside) {
      const [x, y, z]: AutoMovieVector3Tuple = minus(at(posed, v), now.origin);
      const [p, q, r]: number[] = now.axes.map(([i, j, k]): number => i * x + j * y + k * z);
      const point: AutoMovieVector3Tuple = [0, 1, 2].map((axis: number): number =>
        home.origin[axis]! + p! * home.axes[0][axis]! + q! * home.axes[1][axis]! + r! * home.axes[2][axis]!,
      ) as AutoMovieVector3Tuple;
      // Nothing outside the box is nearer than the box.
      const off: number = gap(point);
      if (off > 0 && off >= least) continue;
      least = Math.min(least, query(point).signedDistance);
    }
    return least;
  };
}

/** An orthonormal frame that rides three vertices. */
interface IFrame {
  origin: AutoMovieVector3Tuple;
  axes: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];
}

function frame(positions: ArrayLike<number>, a: number, b: number, c: number): IFrame {
  const origin: AutoMovieVector3Tuple = at(positions, a);
  const x: AutoMovieVector3Tuple = unit(minus(at(positions, b), origin));
  const z: AutoMovieVector3Tuple = unit(cross(x, minus(at(positions, c), origin)));
  return { origin, axes: [x, cross(z, x), z] };
}

function at(positions: ArrayLike<number>, v: number): AutoMovieVector3Tuple {
  return [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
}

function minus(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const length: number = Math.hypot(...a);
  return [a[0] / length, a[1] / length, a[2] / length];
}
