import { AutoMovieGeometryPlanarAreaOperations } from "@automovie/geometry";
import type {
  IAutoMovieFilmDeliveryMeshes,
  IAutoMovieGarmentCut,
} from "@automovie/interface";

// The flat subject comprises the cut outlines, including allowances, and the loops inside them.
// Do not substitute the stitch lines or a worn surface for the cut.
/** Read a flat garment cut as one mesh for each panel. One whose outline crosses itself is drawn in its parts, one without an area is left out, and both are told. */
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
    const area = AutoMovieGeometryPlanarAreaOperations.triangulatePlanarParts(
      points,
      holes,
      panel,
    );
    if (area.value.length === 0) {
      lacks.push(
        `The outline of the panel "${panel}" encloses no area and is left out.`,
      );
      continue;
    }
    if (!area.success)
      lacks.push(`The outline of the panel is drawn in parts: ${area.errors[0]!.reason}.`);
    const positions: number[] = [];
    const indices: number[] = [];
    for (const { points: corners, triangles } of area.value) {
      const base: number = positions.length / 3;
      for (const { x, y } of corners) positions.push(x, y, 0);
      for (const corner of triangles) indices.push(base + corner);
    }
    meshes.push({
      id: panel,
      mesh: {
        positions,
        indices,
        normals: null,
        uvs: null,
        skin: null,
      },
    });
  }
  return { id: cut.name, meshes, lacks };
}
