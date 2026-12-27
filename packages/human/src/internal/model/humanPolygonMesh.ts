import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPhysicalHullFaces,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieRingModule,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Join consecutive measured rings along the side faces of their convex hull,
 * including the pitched jaw. Preserve the original point indices across both sides of every ring.
 *
 * @param solidOf The solid of a band by its id, whose points are those of its two rings in this
 *   order, in any frame without a turn. A band without one finds its own hull.
 */
export function humanPolygonMesh(
  module: IAutoMovieRingModule,
  solidOf: (id: string) => IAutoMoviePhysicalShape | undefined = () => undefined,
): IAutoMovieMesh {
  const positions: number[] = [];
  const indices: number[] = [];
  const starts: number[] = [];
  function append(p: IAutoMovieVector3): number {
    // Detects arithmetic overflow in ring vertex norm.
    if (AutoMovieGeometryMath.hypot(p.x, p.y, p.z) === Infinity)
      throw new Error("Nonfinite ring point.");
    positions.push(p.x, p.y, p.z);
    return positions.length / 3 - 1;
  }
  if (module.rings.length < 2) throw new Error("Missing polygon band.");
  for (const ring of module.rings) {
    if (!(ring.depth > 0 && ring.breadth > 0 && ring.points.length >= 3))
      throw new Error("Collapsed polygon section.");
    starts.push(positions.length / 3);
    for (const p of ring.points) append(p);
  }
  for (let i: number = 1; i < module.rings.length; ++i) {
    const lower: IAutoMovieVector3[] = module.rings[i - 1]!.points;
    // A pole below the first ring closes the solid with a band of its own.
    const solid: IAutoMoviePhysicalShape | undefined =
      solidOf(`${module.bone}.${module.basePole === undefined ? i - 1 : i}`);
    const { points, hull }: IBand = solid?.kind === "hull" && solid.hull
      ? { points: solid.points, hull: solid.hull }
      : bandOf([...lower, ...module.rings[i]!.points]);
    // The corners of a face are the very points that the hull was built from.
    const numbers: ReadonlyMap<IAutoMovieVector3, number> = new Map(
      points.map((point, k): [IAutoMovieVector3, number] => [point, k]),
    );
    const first: number = starts[i - 1]!;
    const covered: Set<number> = new Set();
    for (const face of hull.faces) {
      const loop: number[] = face.loop.map(
        (p: IAutoMovieVector3): number => numbers.get(p) ?? -1,
      );
      if (loop.includes(-1)) throw new Error("Unknown ring vertex.");
      if (loop.every((k: number): boolean => k < lower.length) ||
          loop.every((k: number): boolean => k >= lower.length)) continue;
      for (const k of loop) covered.add(k);
      for (let j: number = 2; j < loop.length; ++j)
        indices.push(first + loop[0]!, first + loop[j - 1]!, first + loop[j]!);
    }
    if (covered.size !== points.length)
      throw new Error("Incomplete polygon band.");
  }
  for (const i of [0, module.rings.length - 1]) {
    const ring: IAutoMovieRingModule.IRing = module.rings[i]!;
    const apex: number = append(
      (i === 0 ? module.basePole : module.pole) ?? ring.centre,
    );
    for (let j: number = 0; j < ring.points.length; ++j) {
      const a: number = starts[i]! + j;
      const b: number = starts[i]! + (j + 1) % ring.points.length;
      if (i === 0) indices.push(apex, b, a);
      else indices.push(apex, a, b);
    }
  }
  return { positions, indices, normals: null, uvs: null, skin: null };
}

/** The points of two rings and their hull. */
interface IBand {
  readonly points: readonly IAutoMovieVector3[];
  readonly hull: IAutoMoviePhysicalHullFaces.IHull;
}

function bandOf(points: readonly IAutoMovieVector3[]): IBand {
  return {
    points,
    hull: AutoMovieGeometryPhysicalHullFaces.build(points, false),
  };
}
