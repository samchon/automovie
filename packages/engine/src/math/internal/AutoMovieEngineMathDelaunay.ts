import type {
  IAutoMovieTetrahedralizedMesh,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../AutoMovieEngineVector3";

/*
 * Delaunay construction and predicates shared by the public math operations.
 */
export namespace AutoMovieEngineMathDelaunay {
  /*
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

  /*
   * Qhull's default joggle, in machine epsilons of the largest coordinate
   * (`qh_JOGGLEdefault`).
   */
  export const JOGGLE: number = 30000;

  /*
   * The seed domain of the joggle's draws, so no other draw shares them.
   */
  export const DOMAIN: number = 3438;
  /*
   * Each point's neighbours along the mesh's edges, ascending.
   * Parameter mesh: The mesh.
   * Parameter n: The number of points.
   * Returns: The neighbour lists by point.
   */
  export function delaunayNeighboursImplementation(
    mesh: IAutoMovieTetrahedralizedMesh,
    n: number,
  ): number[][] {
    const neighbours: number[][] = Array.from(
      { length: n },
      (): number[] => [],
    );
    for (const t of mesh.tetrahedra)
      for (let a: number = 0; a < 4; a++)
        for (let b: number = 0; b < 4; b++)
          if (a !== b) neighbours[t[a]!]!.push(t[b]!);
    return neighbours.map((list: number[]): number[] =>
      list
        .sort((a: number, b: number): number => a - b)
        .filter(
          (point: number, index: number): boolean =>
            index === 0 || point !== list[index - 1],
        ),
    );
  }

  /*
   * A tetrahedron's signed volume times six: positive when its fourth point
   * lies on the side the first three's right-hand normal faces.
   * Parameter points: The points.
   * Parameter t: The tetrahedron.
   * Returns: Cubic metres times six.
   */
  export function delaunayVolumeImplementation(
    points: readonly IAutoMovieVector3[],
    t: readonly [number, number, number, number],
  ): number {
    const a: IAutoMovieVector3 = points[t[0]]!;
    return AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.cross(
        AutoMovieEngineVector3.subtract(points[t[1]]!, a),
        AutoMovieEngineVector3.subtract(points[t[2]]!, a),
      ),
      AutoMovieEngineVector3.subtract(points[t[3]]!, a),
    );
  }

  /*
   * A tetrahedron's indices ordered to a positive volume.
   * Parameter points: The points.
   * Parameter t: The tetrahedron.
   * Returns: The same corners, the first two swapped when the volume is
   * negative.
   */
  export function orientDelaunayTetrahedronImplementation(
    points: readonly IAutoMovieVector3[],
    t: [number, number, number, number],
  ): [number, number, number, number] {
    return delaunayVolumeImplementation(points, t) >= 0
      ? t
      : [t[1], t[0], t[2], t[3]];
  }

  /*
   * Prepare whether points lie strictly inside a tetrahedron's circumsphere.
   * Parameter points: The points.
   * Parameter t: The tetrahedron.
   * Returns: A reader of whether a point lies inside; false for a flat
   * tetrahedron.
   */
  export function prepareDelaunayCircumscribesImplementation(
    points: readonly IAutoMovieVector3[],
    t: readonly [number, number, number, number],
  ): (p: IAutoMovieVector3) => boolean {
    // The circumcentre c solves 2 (q_k - a) · c = |q_k|² - |a|² for the
    // three other corners q_k, by Cramer's rule.
    const a: IAutoMovieVector3 = points[t[0]]!;
    const rows: IAutoMovieVector3[] = [t[1], t[2], t[3]].map(
      (i: number): IAutoMovieVector3 =>
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(points[i]!, a),
          2,
        ),
    );
    const rhs: number[] = [t[1], t[2], t[3]].map(
      (i: number): number =>
        AutoMovieEngineVector3.dot(points[i]!, points[i]!) -
        AutoMovieEngineVector3.dot(a, a),
    );
    function det(
      u: IAutoMovieVector3,
      v: IAutoMovieVector3,
      w: IAutoMovieVector3,
    ): number {
      return AutoMovieEngineVector3.dot(u, AutoMovieEngineVector3.cross(v, w));
    }
    function column(k: number): IAutoMovieVector3[] {
      return rows.map(
        (r: IAutoMovieVector3, i: number): IAutoMovieVector3 =>
          k === 0
            ? { x: rhs[i]!, y: r.y, z: r.z }
            : k === 1
              ? { x: r.x, y: rhs[i]!, z: r.z }
              : { x: r.x, y: r.y, z: rhs[i]! },
      );
    }
    const d: number = det(rows[0]!, rows[1]!, rows[2]!);
    if (d === 0) return (): boolean => false;
    const [cx, cy, cz] = [0, 1, 2].map((k: number): number => {
      const m: IAutoMovieVector3[] = column(k);
      return det(m[0]!, m[1]!, m[2]!) / d;
    }) as [number, number, number];
    const c: IAutoMovieVector3 = { x: cx, y: cy, z: cz };
    const radius: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(a, c),
    );
    return (p: IAutoMovieVector3): boolean =>
      AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(p, c)) <
      radius;
  }

  /*
   * A tetrahedron of the growing mesh with its circumsphere.
   */
  interface ICell {
    /*
     * Its four points, positively oriented.
     */
    corners: [number, number, number, number];

    /*
     * Whether a point lies strictly inside its circumsphere.
     */
    circumscribes: (p: IAutoMovieVector3) => boolean;
  }

  /*
   * A face of a removed tetrahedron: its corners in the tetrahedron's order, and
   * from the least to the greatest.
   */
  interface IFace {
    corners: readonly [number, number, number];
    low: number;
    middle: number;
    high: number;
  }

  /*
   * One face by its three corners.
   */
  function face(a: number, b: number, c: number): IFace {
    const low: number = Math.min(a, b, c);
    const high: number = Math.max(a, b, c);
    return { corners: [a, b, c], low, middle: a + b + c - low - high, high };
  }
}
