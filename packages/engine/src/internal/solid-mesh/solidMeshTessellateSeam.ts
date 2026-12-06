import type { IAutoMovieSolidMesh } from "@automovie/interface";

import { solidMeshTessellatePoint } from "./solidMeshTessellatePoint";
import { solidMeshWriteEmit } from "./solidMeshWriteEmit";
import { solidMeshWriteOwner } from "./solidMeshWriteOwner";
import { solidMeshWriteVertex } from "./solidMeshWriteVertex";

export function solidMeshTessellateSeam(
  mesh: IAutoMovieSolidMesh.IMesh,
  seam: IAutoMovieSolidMesh.ISeam,
): IAutoMovieSolidMesh.IJoined {
  const count: number = seam.hostLoop.chart.length;
  const period: number | undefined = seam.blend.period;
  if (
    (seam.blend.orientation !== 1 && seam.blend.orientation !== -1) ||
    period === undefined ||
    period <= 0
  )
    throw new Error(
      "A closed seam requires an actual periodic blend with an explicit outward orientation.",
    );
  const phases: readonly number[] =
    seam.phases ??
    Array.from(
      { length: count },
      (_: unknown, k: number): number => (2 * Math.PI * k) / count,
    );
  if (
    seam.rows < 1 ||
    seam.length <= 0 ||
    count < 3 ||
    seam.partLoop.chart.length !== count ||
    phases.length !== count ||
    phases.some(
      (value: number, k: number): boolean =>
        k > 0 &&
        (value <= phases[k - 1]! || value - phases[k - 1]! >= period / 2),
    ) ||
    phases[count - 1]! - phases[0]! >= period ||
    phases[0]! + period - phases[count - 1]! >= period / 2
  )
    throw new Error(
      "A closed seam needs matching columns and increasing clock gaps below half its actual period.",
    );
  const before: [number, number, number, number] = [
    mesh.positions.length,
    mesh.indices.length,
    mesh.coordinates.length,
    mesh.owners.length,
  ];
  try {
    const hostOwner: number = solidMeshWriteOwner(
      mesh,
      seam.host,
    );
    const partOwner: number = solidMeshWriteOwner(
      mesh,
      seam.part,
    );
    const blendOwner: number = solidMeshWriteOwner(
      mesh,
      seam.blend,
    );
    const grid: number[][] = seam.hostLoop.chart.map(
      (host: [number, number], k: number): number[] => {
        const phase: number = phases[k]!;
        const part: [number, number] = seam.partLoop.chart[k]!;
        const ids: number[] = [
          solidMeshWriteVertex(
            mesh,
            solidMeshTessellatePoint(seam.host, host[0], host[1]),
            hostOwner,
            host[0],
            host[1],
          ),
        ];
        for (let i: number = 1; i < seam.rows; i++) {
          const station: number = (seam.length * i) / seam.rows;
          ids.push(
            solidMeshWriteVertex(
              mesh,
              solidMeshTessellatePoint(seam.blend, station, phase),
              blendOwner,
              station,
              phase,
            ),
          );
        }
        ids.push(
          solidMeshWriteVertex(
            mesh,
            solidMeshTessellatePoint(seam.part, part[0], part[1]),
            partOwner,
            part[0],
            part[1],
          ),
        );
        return ids;
      },
    );
    const triangles: [number, number, number][] = [];
    for (let k: number = 0; k < count; k++)
      for (let i: number = 0; i < seam.rows; i++) {
        const a: number = grid[k]![i]!;
        const b: number = grid[(k + 1) % count]![i]!;
        const c: number = grid[(k + 1) % count]![i + 1]!;
        const d: number = grid[k]![i + 1]!;
        triangles.push([a, b, c], [a, c, d]);
      }

    // Columns advance clock before transverse, opposite the blend's kernel chart order.
    solidMeshWriteEmit(
      mesh,
      triangles,
      -seam.blend.orientation,
      true,
    );
    return {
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
    };
  } catch (error: unknown) {
    mesh.positions.length = before[0];
    mesh.indices.length = before[1];
    mesh.coordinates.length = before[2];
    mesh.owners.length = before[3];
    throw error;
  }
}
