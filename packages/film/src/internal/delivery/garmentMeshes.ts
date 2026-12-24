import { AutoMovieGeometryPlanarAreaOperations } from "@automovie/geometry";
import type {
  IAutoMovieFilmDeliveryMeshes,
  IAutoMovieGarmentCut,
} from "@automovie/interface";

// The flat subject comprises the cut outlines, including allowances, and the loops inside them.
// Do not substitute the stitch lines or a worn surface for the cut.
/** Read a flat garment cut as one mesh for each panel. A panel whose outline has no area is left out and told. */
export function garmentMeshes(
  cut: IAutoMovieGarmentCut,
): Omit<IAutoMovieFilmDeliveryMeshes, "type"> & { lacks: string[] } {
  const meshes: IAutoMovieFilmDeliveryMeshes.IMesh[] = [];
  const lacks: string[] = [];
  for (const { id } of cut.pattern.panels)
    if (!cut.outlines.some(({ panel }): boolean => panel === id))
      lacks.push(`The panel "${id}" has no outline and is left out.`);
  for (const { panel, points, holes = [] } of cut.outlines) {
    if (!cut.pattern.panels.some(({ id }): boolean => id === panel))
      lacks.push(`The outline "${panel}" belongs to no panel of the pattern.`);
    const area = AutoMovieGeometryPlanarAreaOperations.triangulateRegion(
      points,
      holes,
      panel,
    );
    if (!area.success) {
      lacks.push(
        `The outline of the panel "${panel}" encloses no area and is left out.`,
      );
      continue;
    }
    meshes.push({
      id: panel,
      mesh: {
        positions: area.value.points.flatMap(({ x, y }): number[] => [x, y, 0]),
        indices: area.value.triangles,
        normals: null,
        uvs: null,
        skin: null,
      },
    });
  }
  return { id: cut.name, meshes, lacks };
}
