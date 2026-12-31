import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { installPhysicalHullTables } from "./installPhysicalHullTables";
import { writePhysicalHullAxes } from "./writePhysicalHullAxes";

/**
 * Reflect a built hull onto the reflected points of its source.
 *
 * A reflection keeps every face, distance and corner, so the known incidence is used
 * again. Each loop is reversed to stay counter clockwise seen from outside, and turned to
 * the corner at which a loop of its normal starts.
 *
 * @param points The source's points reflected by `mirrorPhysicalHullPoints`, in their order.
 * @param source The hull of the source points.
 * @param across The axis whose coordinate changes its sign.
 * @returns The hull of `points`, whose corners are those points themselves.
 * @throws RangeError when a corner of the source has no reflected point.
 */
export function mirrorPhysicalHullFaces(
  points: readonly IAutoMovieVector3[],
  source: IAutoMoviePhysicalHullFaces.IHull,
  across: "x" | "y" | "z" = "x",
): IAutoMoviePhysicalHullFaces.IHull {
  const sx: number = across === "x" ? -1 : 1;
  const sy: number = across === "y" ? -1 : 1;
  const sz: number = across === "z" ? -1 : 1;
  const flip = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: sx * x,
    y: sy * y,
    z: sz * z,
  });
  const reflected: Map<IAutoMovieVector3, IAutoMovieVector3> = new Map();
  // The vertices keep the order of the points, so one walk pairs both.
  let next: number = 0;
  const vertices: IAutoMovieVector3[] = source.vertices.map((vertex) => {
    const { x, y, z } = flip(vertex);
    while (next < points.length) {
      const point: IAutoMovieVector3 = points[next++]!;
      if (point.x === x && point.y === y && point.z === z) {
        reflected.set(vertex, point);
        return point;
      }
    }
    throw new RangeError("A corner of the source hull has no reflected point");
  });
  /** The corners by their coordinates, for a stored hull whose loops have records of their own. */
  let places: Map<string, IAutoMovieVector3> | undefined;
  const corner = (vertex: IAutoMovieVector3): IAutoMovieVector3 => {
    const known: IAutoMovieVector3 | undefined = reflected.get(vertex);
    if (known !== undefined) return known;
    places ??= new Map(vertices.map((point) => [placeOf(point), point]));
    const point: IAutoMovieVector3 | undefined = places.get(placeOf(flip(vertex)));
    if (point === undefined)
      throw new RangeError("A face of the source hull has an unknown corner");
    reflected.set(vertex, point);
    return point;
  };
  const axes: Float64Array = new Float64Array(6);
  const hull: IAutoMoviePhysicalHullFaces.IHull = {
    faces: source.faces.map((face): IAutoMoviePhysicalHullFaces.IFace => {
      const normal: IAutoMovieVector3 = flip(face.normal);
      const loop: IAutoMovieVector3[] = face.loop.map(corner).reverse();
      return { normal, offset: face.offset, loop: turnLoop(loop, normal, axes) };
    }),
    vertices,
    centre: flip(source.centre),
    radius: source.radius,
    depth: source.depth,
    buried: source.buried,
    tolerance: source.tolerance,
  };
  installPhysicalHullTables(hull);
  return hull;
}

/** Turn a loop to its corner lowest on the first axis of its normal, then on the second. */
function turnLoop(
  loop: IAutoMovieVector3[],
  { x: nx, y: ny, z: nz }: IAutoMovieVector3,
  axes: Float64Array,
): IAutoMovieVector3[] {
  writePhysicalHullAxes(nx, ny, nz, axes);
  let start: number = 0;
  let leastU: number = Infinity;
  let leastV: number = Infinity;
  for (let i: number = 0; i < loop.length; ++i) {
    const { x, y, z } = loop[i]!;
    const u: number = x * axes[0]! + y * axes[1]! + z * axes[2]!;
    const v: number = x * axes[3]! + y * axes[4]! + z * axes[5]!;
    if (u < leastU || (u === leastU && v < leastV)) {
      start = i;
      leastU = u;
      leastV = v;
    }
  }
  return start === 0 ? loop : [...loop.slice(start), ...loop.slice(0, start)];
}

/** Both zeros are one place. */
function placeOf({ x, y, z }: IAutoMovieVector3): string {
  return `${x},${y},${z}`;
}
