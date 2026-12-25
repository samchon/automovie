import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { solidMeshTessellatePoint } from "./solidMeshTessellatePoint";
import { solidMeshWriteEmit } from "./solidMeshWriteEmit";
import { solidMeshWriteOwner } from "./solidMeshWriteOwner";
import { solidMeshWriteVertex } from "./solidMeshWriteVertex";

export function solidMeshTessellateSeam(
  mesh: IAutoMovieSolidMesh.IMesh,
  seam: IAutoMovieSolidMesh.ISeam,
): IAutoMovieResult<IAutoMovieSolidMesh.IJoined, IAutoMovieGeometryError, null> {
  const count: number = seam.hostLoop.chart.length;
  const period: number | undefined = seam.blend.period;
  if (
    (seam.blend.orientation !== 1 && seam.blend.orientation !== -1) ||
    period === undefined ||
    !Number.isFinite(period) ||
    period <= 0
  )
    return refuseGeometry(
      "mesh",
      "A closed seam requires an actual periodic blend with an explicit outward orientation.",
      { path: "seam.blend", value: seam.blend.name },
    );
  const phases: readonly number[] = seam.phases;
  if (
    !Number.isSafeInteger(seam.rows) ||
    seam.rows < 1 ||
    !Number.isFinite(seam.length) ||
    seam.length <= 0 ||
    count < 3 ||
    seam.partLoop.chart.length !== count ||
    phases.length !== count ||
    phases.some(
      (value: number, k: number): boolean =>
        !Number.isFinite(value) ||
        (k > 0 &&
          (value <= phases[k - 1]! || value - phases[k - 1]! >= period / 2)),
    ) ||
    phases[count - 1]! - phases[0]! >= period ||
    phases[0]! + period - phases[count - 1]! >= period / 2
  )
    return refuseGeometry(
      "mesh",
      "A closed seam needs matching columns and increasing clock gaps below half its actual period.",
      { path: "seam.phases", value: phases },
    );
  const positions: number = mesh.positions.length;
  const indices: number = mesh.indices.length;
  const coordinates: number = mesh.coordinates.length;
  const owners: number = mesh.owners.length;
  let published: boolean = false;
  let warnings: IAutoMovieGeometryError[] | undefined;
  function sample(
    surface: IAutoMovieSolidSurface,
    u: number,
    v: number,
  ): ReturnType<typeof solidMeshTessellatePoint> {
    const result: ReturnType<typeof solidMeshTessellatePoint> =
      solidMeshTessellatePoint(surface, u, v);
    if (result.warnings !== undefined)
      for (const warning of result.warnings) (warnings ??= []).push(warning);
    return result.success || warnings === undefined
      ? result
      : { ...result, warnings };
  }
  try {
    const hostOwner: number = solidMeshWriteOwner(mesh, seam.host);
    const partOwner: number = solidMeshWriteOwner(mesh, seam.part);
    const blendOwner: number = solidMeshWriteOwner(mesh, seam.blend);
    const grid: number[][] = [];
    for (let k: number = 0; k < count; ++k) {
      const phase: number = phases[k]!;
      const host: AutoMovieVector2Tuple = seam.hostLoop.chart[k]!;
      const part: AutoMovieVector2Tuple = seam.partLoop.chart[k]!;
      const hostPoint: ReturnType<typeof sample> = sample(
        seam.host,
        host[0],
        host[1],
      );
      if (!hostPoint.success) return hostPoint;
      const ids: number[] = [
          solidMeshWriteVertex(
            mesh,
            hostPoint.value,
            hostOwner,
            host[0],
            host[1],
          ),
        ];
      for (let i: number = 1; i < seam.rows; i++) {
        const station: number = (seam.length * i) / seam.rows;
        const blend: ReturnType<typeof sample> = sample(
          seam.blend,
          station,
          phase,
        );
        if (!blend.success) return blend;
        ids.push(
          solidMeshWriteVertex(mesh, blend.value, blendOwner, station, phase),
        );
      }
      const partPoint: ReturnType<typeof sample> = sample(
        seam.part,
        part[0],
        part[1],
      );
      if (!partPoint.success) return partPoint;
      ids.push(
          solidMeshWriteVertex(
            mesh,
            partPoint.value,
            partOwner,
            part[0],
            part[1],
          ),
        );
      grid.push(ids);
    }
    const triangles: AutoMovieVector3Tuple[] = [];
    for (let k: number = 0; k < count; k++)
      for (let i: number = 0; i < seam.rows; i++) {
        const a: number = grid[k]![i]!;
        const b: number = grid[(k + 1) % count]![i]!;
        const c: number = grid[(k + 1) % count]![i + 1]!;
        const d: number = grid[k]![i + 1]!;
        triangles.push([a, b, c], [a, c, d]);
      }

    // Columns advance clock before transverse, opposite the blend's kernel chart order.
    solidMeshWriteEmit(mesh, triangles, -seam.blend.orientation, true);
    published = true;
    return {
      success: true,
      ...(warnings === undefined ? {} : { warnings }),
      value: {
        host: {
          kind: seam.hostLoop.kind,
          vertices: grid.map((column: number[]): number => column[0]!),
          chart: seam.hostLoop.chart,
        },
        part: {
          kind: seam.partLoop.kind,
          vertices: grid.map((column: number[]): number => column[seam.rows]!),
          chart: seam.partLoop.chart,
        },
      },
    };
  } finally {
    if (!published) {
      mesh.positions.length = positions;
      mesh.indices.length = indices;
      mesh.coordinates.length = coordinates;
      mesh.owners.length = owners;
    }
  }
}
