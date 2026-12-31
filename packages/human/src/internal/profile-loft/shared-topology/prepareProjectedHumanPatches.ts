import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

type Point = AutoMovieVector3Tuple;

interface ICorner {
  readonly point: Point;
  readonly across: Point;
  readonly along: Point;
  readonly twist: Point;
}

/**
 * Construct one Hermite lattice on the landed courses. A measured row
 * owns both tangent controls and the mixed derivative at each site.
 * Give every panel a unit parameter interval. The harmonic chord length
 * converts a physical direction into the derivative for that interval
 * without allowing a long neighbour to dominate a short return.
 */
export function prepareProjectedHumanPatches(
  rows: readonly (readonly Point[])[],
  meridians?: readonly (readonly Point[])[],
  normals?: readonly (readonly (Point | undefined)[])[],
): (column: number, row: number) => Point[] {
  const count: number = rows.length;
  const handle = (
    point: Point, before: Point | undefined, after: Point | undefined,
    normal: Point | undefined, direction?: Point,
  ): Point => {
    const left: Point | undefined = before && AutoMovieGeometrySolidVector.sub(point, before);
    const right: Point | undefined = after && AutoMovieGeometrySolidVector.sub(after, point);
    const h: number = left ? AutoMovieGeometrySolidVector.norm(left) : 0;
    const k: number = right ? AutoMovieGeometrySolidVector.norm(right) : 0;
    if ((left && h === 0) || (right && k === 0)) return [0, 0, 0];
    const span: number = left && right ? 2 * h * k / (h + k) : h + k;
    const vector: Point = direction ?? (left && right
      ? AutoMovieGeometrySolidVector.combine([[1 / h, left], [1 / k, right]]) : left ?? right ?? [0, 0, 0]);
    const tangent: Point | null = AutoMovieGeometrySolidVector.unit(normal
      ? AutoMovieGeometrySolidVector.sub(vector, AutoMovieGeometrySolidVector.scale(normal, AutoMovieGeometrySolidVector.dot(vector, normal))) : vector);
    return tangent ? AutoMovieGeometrySolidVector.scale(tangent, span / 3) : [0, 0, 0];
  };
  const along: Point[][] = rows.map((line, i) => line.map((p, j) => {
    const controls = meridians?.[i];
    const end: number = j === 0 ? 0 : j + 1 === line.length ? 2 : -1;
    const direction: Point | undefined = controls && end >= 0
      ? AutoMovieGeometrySolidVector.sub(controls[end + 1]!, controls[end]!) : undefined;
    return handle(p, line[j - 1], line[j + 1], normals?.[i]?.[j], direction);
  }));
  const lattice: ICorner[][] = rows.map((line, i) => {
    const prev: number = (i + count - 1) % count;
    const next: number = (i + 1) % count;
    return line.map((point, j): ICorner => ({
      point,
      across: handle(point, rows[prev]![j], rows[next]![j], normals?.[i]?.[j]),
      along: along[i]![j]!,
      // A handle already contains the longitudinal factor of one
      // third. The centred transverse derivative contributes one sixth.
      twist: AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(along[next]![j]!, along[prev]![j]!), 1 / 6),
    }));
  });
  return (column: number, row: number): Point[] => {
    const net: Point[] = new Array<Point>(16);
    const corner = (i: number, j: number, at: number, u: number, v: number): void => {
      const { point, across, along, twist } = lattice[i]![j]!;
      net[at] = point;
      net[at + u] = AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(across, u));
      net[at + 4 * v] = AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(along, v));
      net[at + u + 4 * v] = AutoMovieGeometrySolidVector.combine([[1, point], [u, across], [v, along], [u * v, twist]]);
    };
    const next: number = (column + 1) % count;
    corner(column, row, 0, 1, 1);
    corner(next, row, 3, -1, 1);
    corner(column, row + 1, 12, 1, -1);
    corner(next, row + 1, 15, -1, -1);
    return net;
  };
}
