import {
  AutoMovieGeometryMeshCrossingQuery as Crossing,
  AutoMovieGeometryMeshInspectionOperations as Inspection,
  AutoMovieGeometryMeshSeparationOperations as Separation,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieMesh,
  IAutoMovieSoftBounds,
} from "@automovie/interface";

import { bounds } from "./bounds";
import type { garmentBranchMargins } from "./garmentBranchMargins";
import { separated } from "./separated";

/**
 * Check the actual posed surfaces at a fitting stance.
 *
 * A gap query alone misses an edge piercing the interior of a triangle.
 * Check crossing first and test containment only on closed solids. Prepare
 * each surface only when its bounds meet a layer, once per placement.
 */
export function branchClearance(
  obstacles: readonly IAutoMovieGarmentWearer.IObstacle[],
): (
  mesh: IAutoMovieMesh,
  box: IAutoMovieSoftBounds,
  margins: ReturnType<typeof garmentBranchMargins>,
) => string[] {
  const checks = obstacles.map(({ id, mesh, closed }) => {
    const box: IAutoMovieSoftBounds = bounds(mesh.positions);
    let crossing: Crossing | undefined;
    let gap: Separation.IMeshGapSurface | undefined;
    let within: ((point: readonly number[]) => { readonly inside: boolean }) | undefined;
    return {
      id, box,
      crosses(other: IAutoMovieMesh): boolean {
        crossing ??= Crossing.prepare(mesh);
        return crossing.crosses(other);
      },
      inside(other: IAutoMovieMesh): boolean {
        if (!closed) return false;
        // Only the side of a point is read, so no winding number is prepared.
        within ??= Inspection.createMeshWindingQuery(mesh, true);
        const p = other.positions;
        for (let i = 0; i < p.length; i += 3) {
          if (p[i]! < box.min.x || p[i]! > box.max.x ||
              p[i + 1]! < box.min.y || p[i + 1]! > box.max.y ||
              p[i + 2]! < box.min.z || p[i + 2]! > box.max.z) continue;
          if (within([p[i]!, p[i + 1]!, p[i + 2]!]).inside) return true;
        }
        return false;
      },
      surface(): Separation.IMeshGapSurface {
        gap ??= Separation.prepareMeshGapSurface(mesh, id);
        return gap;
      },
    };
  });
  return (mesh, box, { maximum, faces }): string[] => {
    const findings: string[] = [];
    let garment: Separation.IMeshGapSurface | undefined;
    for (const check of checks) {
      if (separated(box, check.box, maximum)) continue;
      if (check.crosses(mesh)) findings.push(`The layer crosses ${check.id}.`);
      else if (check.inside(mesh))
        findings.push(`The layer enters ${check.id}.`);
      else if (maximum > 0) {
        garment ??= Separation.prepareMeshGapSurface(mesh, "layer");
        const { distance, first } = Separation.locateMeshGap(
          garment,
          check.surface(),
          faces ? { first: faces } : undefined,
        );
        if (faces && distance < 0)
          findings.push(`The layer lacks ${-distance} m of clearance from ${check.id} at [${first.join(", ")}] m.`);
        else if (!faces && distance < maximum)
          findings.push(`The layer is ${distance} m from ${check.id} at [${first.join(", ")}] m. It needs ${maximum} m.`);
      }
    }
    return findings;
  };
}
