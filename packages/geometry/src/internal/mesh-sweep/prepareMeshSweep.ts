import type {
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieMeshSweep,
  IAutoMovieOrientedPlane,
  IAutoMovieRegionTriangulation,
  IAutoMovieResult,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { canonicalRegion } from "../planar-region/canonicalRegion";
import { trianglesOf } from "../planar-region/trianglesOf";
import { add, scale as scaleVector } from "../vectors/vector3";
import type { ICompiledSweepSurface } from "./ICompiledSweepSurface";
import type { ISweepMeshCap } from "./ISweepMeshCap";
import type { ISweepMeshRing } from "./ISweepMeshRing";
import type { ISweepSectionRow } from "./ISweepSectionRow";
import { attemptSweep } from "./attemptSweep";
import { chordShares } from "./chordShares";
import { compileSweepResult } from "./compileSweepResult";
import { countSweepLoopPoints } from "./countSweepLoopPoints";
import { emitSweepMesh } from "./emitSweepMesh";

/** Prepare admissible rings and cap triangles before writing geometry buffers. */
export function prepareMeshSweep(
  props: IAutoMovieMeshSweep.IProps,
): IAutoMovieResult<() => IAutoMovieMesh, IAutoMovieGeometryError, null> {
  const compiled = compileSweepResult(props.sweep);
  if (!compiled.success) return compiled;
  const surface: ICompiledSweepSurface = compiled.value;
  const spine: IAutoMovieVector3[] = props.sweep.spine.points;
  const rows: number[] =
    props.rows !== undefined
      ? [...props.rows]
      : chordShares(spine).filter(
          // Points that fall together share one ring.
          (u: number, k: number, all: number[]): boolean =>
            k === 0 || u > all[k - 1]!,
        );
  if (rows.length < 2 || rows[0] !== 0 || rows[rows.length - 1] !== 1)
    return refuseGeometry("mesh",
      "sweep mesh rows must run from 0 to 1 with at least two rings",
      { path: "$input.rows", value: rows },
    );
  for (const [k, u] of rows.entries()) {
    if (k > 0 && u <= rows[k - 1]!)
      return refuseGeometry("mesh", `sweep mesh row ${k} must follow row ${k - 1}`, {
        path: `$input.rows[${k}]`, value: u,
      });
  }
  const counts: ReturnType<typeof countSweepLoopPoints> = countSweepLoopPoints(
    props,
  );
  if (!counts.success) return counts;
  // parameters of each loop's ring points: a polygon's corners under parameter correspondence, even otherwise
  const parameters: number[][] = counts.value.map((n: number): number[] =>
    Array.from({ length: n }, (_: unknown, k: number): number => k / n),
  );
  const length: number = surface.path.length;
  const scalePoint: ICompiledSweepSurface["scalePoint"] = surface.scalePoint;
  const rings: ISweepMeshRing[] = [];
  for (const [r, u] of rows.entries()) {
    const placed = attemptSweep(
      `$input.rows[${r}]`, u,
      (): { frame: IAutoMovieOrientedPlane; loops: IAutoMovieVector2[][] } => {
        const row: ISweepSectionRow = surface.prepareRow(u, false);
        const scale: number = surface.scale(u);
        return {
          frame: surface.frame(u),
          loops: parameters.map((ts: number[], l: number): IAutoMovieVector2[] =>
            ts.map((t: number): IAutoMovieVector2 => scalePoint(row.shape(t, l), scale)),
          ),
        };
      },
    );
    if (!placed.success) return placed;
    const { frame, loops } = placed.value;
    const admitted = canonicalRegion(
      loops[0]!,
      loops.slice(1),
      `sweep mesh ring ${r}`,
    );
    if (!admitted.success)
      return {
        ...admitted,
        errors: admitted.errors.map((finding) => ({
          ...finding,
          path: `$input.rows[${r}]`,
        })),
      };
    const plan: Omit<IAutoMovieRegionTriangulation, "triangles"> = admitted.value;
    const winding: number[] = loops.map((loop: IAutoMovieVector2[]): number =>
      Math.sign(measurePlanarArea(loop)),
    );
    if (r > 0)
      for (const [loop, sign] of winding.entries())
        if (sign !== rings[0]!.winding[loop])
          return refuseGeometry("mesh", `sweep mesh ring ${r} loop ${loop} winds the other way from ring 0`, {
            path: `$input.rows[${r}]`, value: u,
          });
    rings.push({
      frame,
      along: u * length,
      winding,
      plan,
      points: plan.points.map((p: IAutoMovieVector2): IAutoMovieVector3 =>
        add(
          frame.origin,
          add(scaleVector(frame.x, p.x), scaleVector(frame.y, p.y)),
        ),
      ),
    });
  }
  const shading: "flat" | "smooth" = props.shading ?? "flat";
  const caps: ISweepMeshCap[] = [];
  if (props.caps ?? true) {
    const ends: ReadonlyArray<readonly [1 | -1, ISweepMeshRing]> = [
      [-1, rings[0]!],
      [1, rings[rings.length - 1]!],
    ];
    for (const [outward, ring] of ends) {
      const { points, rings: loops } = ring.plan;
      caps.push({ outward, ring, triangles: trianglesOf(points, loops) });
    }
  }
  return { ...compiled, value: () => emitSweepMesh(rings, shading, caps) };
}
