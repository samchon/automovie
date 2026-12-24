import type {
  IAutoMovieMeshTarget,
  IAutoMovieModelShapeNet,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { emptyMeshTarget } from "../mesh-building/emptyMeshTarget";
import { pushFlatTriangle } from "../mesh-building/pushFlatTriangle";
import { planarCross } from "../planar-intersection/planarCross";
import { distance } from "../vectors/vector3";
import type { IModelForm } from "./IModelForm";
import { meshForm } from "./meshForm";
import { netBed } from "./netBed";

/** Sweep a rectangular thread once per crossing line. Only the two outer ends are capped. */
export function netForm(shape: IAutoMovieModelShapeNet): IModelForm {
  type Point = IAutoMovieVector2;
  const { width, depth, lap = 0 } = shape;
  if (width <= 0 || depth <= 0)
    throw new RangeError("A net needs positive thread dimensions");
  const mesh: IAutoMovieMeshTarget = emptyMeshTarget();
  if ("corners" in shape) {
    const { corners, pitch } = shape;
    if (corners.length !== 4 || pitch <= 0)
      throw new RangeError("Supply four corners and positive pitch");
    const [a, b, c, d] = [
      corners[0]!,
      corners[1]!,
      corners[2]!,
      corners[3]!,
    ] as const;
    const sign = Math.sign(planarCross(a, b, c));
    if (
      !sign ||
      corners.some((p, i) => sign * planarCross(p, corners[(i + 1) % 4]!, corners[(i + 2) % 4]!) <= 0)
    )
      throw new RangeError("The four net corners must enclose a convex panel");
    const columns = Math.ceil(Math.max(edge(a, b), edge(d, c)) / pitch);
    const rows = Math.ceil(Math.max(edge(a, d), edge(b, c)) / pitch);
    if (
      columns <= 0 ||
      rows <= 0 ||
      !Number.isSafeInteger(columns) ||
      !Number.isSafeInteger(rows)
    )
      throw new RangeError("The net pitch must give representable positive interval counts");
    capacity(columns + rows + 2, 0);
    for (let i = 0; i <= columns; ++i)
      draw(lerp(a, b, i / columns), lerp(d, c, i / columns), true);
    for (let i = 0; i <= rows; ++i)
      draw(lerp(a, d, i / rows), lerp(b, c, i / rows), false);
  } else {
    capacity(shape.columns + shape.rows, shape.seat ? shape.rows : 0);
    netBed(shape, draw);
  }
  return meshForm({ type: "mesh", mesh: { ...mesh, skin: null } }, false);

  function capacity(threads: number, seated: number): void {
    // Six quads per string, eight more for the two changes of slope.
    if ((6 * threads + 8 * seated) * 18 > 0xffffffff)
      throw new RangeError("The net positions exceed array capacity");
  }

  function edge(a: Point, b: Point): number {
    return Math.hypot(b.x - a.x, b.y - a.y);
  }

  function lerp(a: Point, b: Point, t: number): Point {
    if (t === 0 || t === 1) return t === 0 ? a : b;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  function draw(a: Point, b: Point, column: boolean): void {
    const span = edge(a, b);
    // Own thread endpoint distance can overflow binary64.
    if (span <= 0 || span === Infinity)
      throw new RangeError("Collapsed net string");
    const seat = !column && "outline" in shape ? shape.seat : undefined;
    if (seat && (seat.length <= 0 ||
      2 * seat.length >= span))
      throw new RangeError("The two string seats overlap");
    const z = (column ? lap : -lap) / 2;
    const dx = (a.y - b.y) / span * width / 2;
    const dy = (b.x - a.x) / span * width / 2;
    let previous = section(a, z - (seat?.depth ?? 0));
    quad(previous[3]!, previous[2]!, previous[1]!, previous[0]!);
    if (seat) {
      run(section(lerp(a, b, seat.length / span), z));
      run(section(lerp(b, a, seat.length / span), z));
    }
    run(section(b, z - (seat?.depth ?? 0)));
    quad(previous[0]!, previous[1]!, previous[2]!, previous[3]!);

    function section(p: Point, middle: number): IAutoMovieVector3[] {
      const front = middle + depth / 2;
      const back = middle - depth / 2;
      return [
        { x: p.x - dx, y: p.y - dy, z: back },
        { x: p.x + dx, y: p.y + dy, z: back },
        { x: p.x + dx, y: p.y + dy, z: front },
        { x: p.x - dx, y: p.y - dy, z: front },
      ];
    }

    function run(next: IAutoMovieVector3[]): void {
      for (let i = 0; i < 4; ++i) {
        const j = (i + 1) % 4;
        quad(previous[i]!, previous[j]!, next[j]!, next[i]!);
      }
      previous = next;
    }
  }

  function quad(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    c: IAutoMovieVector3,
    d: IAutoMovieVector3,
  ): void {
    const x = distance(a, b);
    const y = distance(a, d);
    pushFlatTriangle(mesh, [
      [a, 0, 0],
      [b, x, 0],
      [c, x, y],
    ]);
    pushFlatTriangle(mesh, [
      [a, 0, 0],
      [c, x, y],
      [d, 0, y],
    ]);
  }
}
