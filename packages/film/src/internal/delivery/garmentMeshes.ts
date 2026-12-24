import { AutoMovieGeometryPlanarAreaOperations } from "@automovie/geometry";
import type { IAutoMovieFilmDeliveryMeshes, IAutoMovieGarmentCut } from "@automovie/interface";

// The flat subject comprises the cut outlines, including allowances.
// Do not substitute the stitch lines or a worn surface for the cut.
/** Read a flat garment cut as one mesh for each panel. Null when an outline has no panel or no area. */
export function garmentMeshes(cut: IAutoMovieGarmentCut): Omit<IAutoMovieFilmDeliveryMeshes, "type"> | null {
  if (!cut.name || !cut.outlines.length || cut.pattern.panels.length !== cut.outlines.length) return null;
  const meshes: IAutoMovieFilmDeliveryMeshes.IMesh[] = [];
  for (const [i, { panel, points }] of cut.outlines.entries()) {
    if (cut.pattern.panels[i]!.id !== panel) return null;
    const area = AutoMovieGeometryPlanarAreaOperations.triangulateRegion(points, [], panel);
    if (!area.success) return null;
    meshes.push({ id: panel, mesh: { positions: area.value.points.flatMap(({ x, y }): number[] => [x, y, 0]),
      indices: area.value.triangles, normals: null, uvs: null, skin: null } });
  }
  return { id: cut.name, meshes };
}
