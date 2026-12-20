import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLoftAperture,
  IAutoMovieHumanLoftApertureConstruction,
} from "@automovie/interface";

import { humanLoftApertureProject } from "./humanLoftApertureProject";

/** Project a dense margin along the aperture's `forward` axis. */
export function humanLoftApertureOutline(
  aperture: IAutoMovieHumanLoftAperture,
  margin: readonly AutoMovieVector3Tuple[],
): IAutoMovieHumanLoftApertureConstruction.IOutline {
  const f: AutoMovieVector3Tuple = aperture.forward;
  let lateral: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    f,
    [0, 1, 0],
  );
  if (Math.hypot(...lateral) < 0.42)
    lateral = AutoMovieGeometrySolidVector.cross(f, [1, 0, 0]);
  const length: number = Math.hypot(...lateral);
  lateral = [lateral[0] / length, lateral[1] / length, lateral[2] / length];
  const up: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(lateral, f);

  let near: number = Infinity;
  let far: number = -Infinity;
  const box: [number, number, number, number] = [
    Infinity,
    Infinity,
    -Infinity,
    -Infinity,
  ];
  const points: [number, number][] = margin.map(
    (q: Readonly<AutoMovieVector3Tuple>): [number, number] => {
      const [u, v] = humanLoftApertureProject(lateral, up, q);
      const depth: number = q[0] * f[0] + q[1] * f[1] + q[2] * f[2];
      near = Math.min(near, depth);
      far = Math.max(far, depth);
      box[0] = Math.min(box[0], u);
      box[1] = Math.min(box[1], v);
      box[2] = Math.max(box[2], u);
      box[3] = Math.max(box[3], v);
      return [u, v];
    },
  );
  return {
    forward: f,
    lateral,
    up,
    points,
    window: [near - aperture.depth, far + aperture.depth],
    box,
    grid: gridOf(points, box),
  };
}

/**
 * The grid of an outline: about `sqrt(n)` cells along its longer side for
 * `n` segments, so a dense margin puts a few segments in each cell it
 * crosses.
 * Parameter points: The projected margin.
 * Parameter box: Its bounding box `[lateral, up]` minimum then maximum.
 */
function gridOf(
  points: readonly [number, number][],
  box: readonly [number, number, number, number],
): IAutoMovieHumanLoftApertureConstruction.IGrid {
  const n: number = points.length;
  const side: number = Math.max(1, Math.ceil(Math.sqrt(n)));
  const size: number =
    Math.max(box[2] - box[0], box[3] - box[1], 1e-9) / side;
  const columns: number = Math.max(1, Math.ceil((box[2] - box[0]) / size));
  const rows: number = Math.max(1, Math.ceil((box[3] - box[1]) / size));
  const cells: number[][] = Array.from(
    { length: columns * rows },
    (): number[] => [],
  );
  const bands: number[][] = Array.from({ length: rows }, (): number[] => []);
  function column(u: number): number {
    return Math.min(columns - 1, Math.max(0, Math.floor((u - box[0]) / size)));
  }
  function rowOf(v: number): number {
    return Math.min(rows - 1, Math.max(0, Math.floor((v - box[1]) / size)));
  }
  for (let i: number = 0; i < n; i++) {
    const a: [number, number] = points[(i + n - 1) % n]!;
    const c: [number, number] = points[i]!;
    const c0: number = column(Math.min(a[0], c[0]));
    const c1: number = column(Math.max(a[0], c[0]));
    const r0: number = rowOf(Math.min(a[1], c[1]));
    const r1: number = rowOf(Math.max(a[1], c[1]));
    for (let w: number = r0; w <= r1; w++) {
      bands[w]!.push(i);
      for (let k: number = c0; k <= c1; k++) cells[w * columns + k]!.push(i);
    }
  }
  return { origin: [box[0], box[1]], size, columns, rows, cells, bands };
}
