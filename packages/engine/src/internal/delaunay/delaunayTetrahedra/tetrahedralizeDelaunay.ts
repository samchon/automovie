import { JOGGLE } from "./JOGGLE";
import { DOMAIN } from "./DOMAIN";
import { orientDelaunayTetrahedronImplementation } from "./orientDelaunayTetrahedronImplementation";
import { prepareDelaunayCircumscribesImplementation } from "./prepareDelaunayCircumscribesImplementation";
import type {
  IAutoMovieTetrahedralizedMesh,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

/**
 * The Delaunay tetrahedralization of points by Bowyer-Watson insertion in their
 * given order.
 *
 * Coplanar and cospherical points, which a body's symmetric joints always hold,
 * leave the floating-point predicates undecided and the insertion with flat or
 * non-Delaunay tetrahedra. The input is therefore joggled as Qhull's `QJ`
 * joggles it (Barber, Dobkin and Huhdanpaa 1996, "The quickhull algorithm for
 * convex hulls", ACM TOMS 22(4); Qhull `user.h` `qh_JOGGLEdefault` and
 * `geom2.c` `qh_detjoggle`): each coordinate moves by a deterministic amount
 * within `JOGGLE` machine epsilons of the points' largest coordinate, and the
 * mesh is the Delaunay mesh of the joggled points it returns.
 * Parameter points: The points.
 * Returns: The mesh, each tetrahedron positively oriented on the joggled
 * points.
 */
export function tetrahedralizeDelaunay(
  points: readonly IAutoMovieVector3[],
): IAutoMovieTetrahedralizedMesh {
  const n: number = points.length;

  // Qhull's joggle: each coordinate within `JOGGLE` epsilons of the
  // largest coordinate, drawn from the point's index and axis.
  const largest: number = Math.max(
    ...points.map((p: IAutoMovieVector3): number =>
      Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)),
    ),
    Number.MIN_VALUE,
  );
  const amount: number = JOGGLE * Number.EPSILON * largest;
  function jog(i: number, axis: number): number {
    return (
      amount * (2 * AutoMovieEngineMath.seededValue(DOMAIN, i, axis) - 1)
    );
  }
  const joggled: IAutoMovieVector3[] = points.map(
    (p: IAutoMovieVector3, i: number): IAutoMovieVector3 => ({
      x: p.x + jog(i, 0),
      y: p.y + jog(i, 1),
      z: p.z + jog(i, 2),
    }),
  );
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    joggled.reduce(
      (s: IAutoMovieVector3, p: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(s, p),
      { x: 0, y: 0, z: 0 },
    ),
    1 / n,
  );
  const radius: number = Math.max(
    ...joggled.map((p: IAutoMovieVector3): number =>
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(p, centre),
      ),
    ),
    Number.MIN_VALUE,
  );

  // A regular tetrahedron whose inscribed sphere, a third of its
  // circumradius, holds every point with room: circumradius 9 r gives an
  // insphere of 3 r.
  const far: number = 9 * radius;
  const all: IAutoMovieVector3[] = [
    ...joggled,
    ...[
      { x: 1, y: 1, z: 1 },
      { x: 1, y: -1, z: -1 },
      { x: -1, y: 1, z: -1 },
      { x: -1, y: -1, z: 1 },
    ].map(
      (c: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineVector3.scale(c, far / Math.sqrt(3)),
        ),
    ),
  ];
  function cell(t: [number, number, number, number]): ICell {
    const corners: [number, number, number, number] =
      orientDelaunayTetrahedronImplementation(all, t);
    return {
      corners,
      circumscribes: prepareDelaunayCircumscribesImplementation(all, corners),
    };
  }
  let cells: ICell[] = [cell([n, n + 1, n + 2, n + 3])];
  for (let i: number = 0; i < n; i++) {
    const p: IAutoMovieVector3 = all[i]!;
    const bad: ICell[] = [];
    const kept: ICell[] = [];
    for (const one of cells) (one.circumscribes(p) ? bad : kept).push(one);
    const faces: IFace[] = bad.flatMap(({ corners: t }): IFace[] => [
      face(t[0], t[1], t[2]),
      face(t[0], t[1], t[3]),
      face(t[0], t[2], t[3]),
      face(t[1], t[2], t[3]),
    ]);
    // A face two removed tetrahedra share lies inside the cavity.
    const inside: boolean[] = faces.map((): boolean => false);
    for (let a: number = 0; a < faces.length; a++)
      for (let b: number = a + 1; b < faces.length; b++)
        if (
          faces[a]!.low === faces[b]!.low &&
          faces[a]!.middle === faces[b]!.middle &&
          faces[a]!.high === faces[b]!.high
        ) {
          inside[a] = true;
          inside[b] = true;
        }
    faces.forEach(({ corners }: IFace, index: number): void => {
      if (!inside[index])
        kept.push(cell([corners[0], corners[1], corners[2], i]));
    });
    cells = kept;
  }
  return {
    tetrahedra: cells
      .map(({ corners }: ICell): [number, number, number, number] => corners)
      .filter((t: readonly number[]): boolean =>
        t.every((v: number): boolean => v < n),
      ),
    points: joggled,
  };
}

/**
 * A tetrahedron of the growing mesh with its circumsphere.
 */
interface ICell {
  /**
   * Its four points, positively oriented.
   */
  corners: [number, number, number, number];

  /**
   * Whether a point lies strictly inside its circumsphere.
   */
  circumscribes: (p: IAutoMovieVector3) => boolean;
}

/**
 * A face of a removed tetrahedron: its corners in the tetrahedron's order, and
 * from the least to the greatest.
 */
interface IFace {
  corners: readonly [number, number, number];
  low: number;
  middle: number;
  high: number;
}

/**
 * One face by its three corners.
 */
function face(a: number, b: number, c: number): IFace {
  const low: number = Math.min(a, b, c);
  const high: number = Math.max(a, b, c);
  return { corners: [a, b, c], low, middle: a + b + c - low - high, high };
}
