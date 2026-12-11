import type {
  IAutoMovieMesh,
  IAutoMovieMeshSweep,
  IAutoMovieMeshTarget,
  IAutoMovieProfilePoint,
  IAutoMovieRegionTriangulation,
  IAutoMovieSweep,
  IAutoMovieSweepFrame,
  IAutoMovieSweepSection,
  IAutoMovieSweepSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { canonicalRegion } from "../planar-region/canonicalRegion";
import { trianglesOf } from "../planar-region/trianglesOf";
import { add, scale as scaleVector } from "../vectors/vector3";
import type { ICompiledSweepSurface } from "./ICompiledSweepSurface";
import type { ISweepMeshRing } from "./ISweepMeshRing";
import type { ISweepSectionRow } from "./ISweepSectionRow";
import { SWEEP_RING_COLUMNS } from "./SWEEP_RING_COLUMNS";
import { chordShares } from "./chordShares";
import { compileSweep } from "./compileSweep";
import { flatWalls } from "./flatWalls";
import { smoothWalls } from "./smoothWalls";

/** Triangulate a sweep with normals and metric UVs. */
export function meshSweep(props: IAutoMovieMeshSweep.IProps): IAutoMovieMesh {
  const surface: IAutoMovieSweepSurface & Partial<ICompiledSweepSurface> =
    compileSweep(props.sweep);
  const spine: IAutoMovieVector3[] = props.sweep.spine.points;
  const rows: number[] =
    props.rows !== undefined ? [...props.rows] : chordShares(spine);
  if (rows.length < 2 || rows[0] !== 0 || rows[rows.length - 1] !== 1)
    throw new Error(
      "sweep mesh rows must run from 0 to 1 with at least two rings",
    );
  rows.forEach((u: number, k: number): void => {
    if (k > 0 && u <= rows[k - 1]!)
      throw new Error(`sweep mesh row ${k} must follow row ${k - 1}`);
  });
  const columns: number = props.columns ?? SWEEP_RING_COLUMNS;
  if (columns < 3)
    throw new Error("sweep mesh columns must be an integer of at least 3");
  // parameters of each loop's ring points: a polygon's corners under parameter correspondence, even otherwise
  const parameters: number[][] = Array.from(
    { length: surface.loops },
    (_: unknown, l: number): number[] => {
      const first: IAutoMovieSweep.IStation = props.sweep.stations[0]!;
      const section: IAutoMovieSweepSection =
        l === 0 ? first.section : first.holes![l - 1]!;
      const n: number =
        props.sweep.correspondence === "parameter" &&
        section.type === "polygon"
          ? section.points.length
          : columns;
      return Array.from(
        { length: n },
        (__: unknown, k: number): number => k / n,
      );
    },
  );
  const length: number = surface.path.length;
  const scalePoint: ICompiledSweepSurface["scalePoint"] = surface.scalePoint!;
  const rings: ISweepMeshRing[] = rows.map(
    (u: number, r: number): ISweepMeshRing => {
      const row: ISweepSectionRow = surface.prepareRow!(u, false);
      const first: IAutoMovieSweepSection.IPoint = row.shape(
        parameters[0]![0]!,
      );
      const scale: number = surface.scale(u);
      const loops: IAutoMovieProfilePoint[][] = parameters.map(
        (ts: number[], l: number): IAutoMovieProfilePoint[] =>
          ts.map(
            (t: number, k: number): IAutoMovieProfilePoint =>
              scalePoint(l === 0 && k === 0 ? first : row.shape(t, l), scale),
          ),
      );
      const admitted = canonicalRegion(loops[0]!, loops.slice(1), `sweep mesh ring ${r}`);
      if (!admitted.success) throw new Error(readGeometryFailureReason(admitted));
      const plan: Omit<IAutoMovieRegionTriangulation, "triangles"> = admitted.value;
      const frame: IAutoMovieSweepFrame = surface.frame(u);
      return {
        frame,
        along: u * length,
        winding: loops.map((loop: IAutoMovieProfilePoint[]): number =>
          Math.sign(measurePlanarArea(loop)),
        ),
        plan,
        points: plan.points.map(
          (p: IAutoMovieProfilePoint): IAutoMovieVector3 =>
            add(
              frame.origin,
              add(scaleVector(frame.x, p.x), scaleVector(frame.y, p.y)),
            ),
        ),
      };
    },
  );
  rings.forEach((ring: ISweepMeshRing, r: number): void => {
    ring.winding.forEach((w: number, l: number): void => {
      if (w !== rings[0]!.winding[l])
        throw new Error(
          `sweep mesh ring ${r} loop ${l} winds the other way from ring 0`,
        );
    });
  });

  const walls: IAutoMovieMesh =
    (props.shading ?? "flat") === "flat"
      ? flatWalls(rings)
      : smoothWalls(rings);
  if (!(props.caps ?? true)) return walls;
  const target: IAutoMovieMeshTarget = {
    positions: walls.positions,
    normals: walls.normals!,
    uvs: walls.uvs!,
    indices: walls.indices!,
  };
  const ends: ReadonlyArray<readonly [1 | -1, ISweepMeshRing]> = [
    [-1, rings[0]!],
    [1, rings[rings.length - 1]!],
  ];
  for (const [outward, ring] of ends) {
    const triangles: number[] = trianglesOf(ring.plan.points, ring.plan.rings);
    const base: number = target.positions.length / 3;
    ring.points.forEach((p: IAutoMovieVector3, k: number): void => {
      target.positions.push(p.x, p.y, p.z);
      target.normals.push(
        ring.frame.normal.x * outward,
        ring.frame.normal.y * outward,
        ring.frame.normal.z * outward,
      );
      target.uvs.push(ring.plan.points[k]!.x, ring.plan.points[k]!.y * outward);
    });
    for (let k: number = 0; k < triangles.length; k += 3)
      target.indices.push(
        base + triangles[k]!,
        base + triangles[k + (outward === 1 ? 1 : 2)]!,
        base + triangles[k + (outward === 1 ? 2 : 1)]!,
      );
  }
  return { ...target, skin: null };
}
