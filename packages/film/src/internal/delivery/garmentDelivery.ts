import { AutoMovieGeometryPlanarAreaOperations } from "@automovie/geometry";
import type { IAutoMovieFilmDeliveryPlan, IAutoMovieGarmentCut } from "@automovie/interface";

// The flat subject comprises the cut outlines, including allowances.
// Do not substitute the stitch lines or a worn surface for the cut.
// @todo `IAutoMovieFilmDeliveryPlan.IRequest` names a kind of subject. Once it
// takes a mesh with an optional skin, morph targets, material and parent, that
// one object replaces this function for a garment.
export function garmentDelivery(cut: IAutoMovieGarmentCut): IAutoMovieFilmDeliveryPlan.IResource[] | null {
  if (!cut.name || !cut.outlines.length || cut.pattern.panels.length !== cut.outlines.length) return null;
  const ids: Set<string> = new Set();
  const resources: IAutoMovieFilmDeliveryPlan.IResource[] = [];
  for (const [i, outline] of cut.outlines.entries()) {
    const { panel, points } = outline;
    if (!panel || ids.has(panel) || cut.pattern.panels[i]!.id !== panel) return null;
    ids.add(panel);
    const mesh = AutoMovieGeometryPlanarAreaOperations.triangulateRegion(points, [], panel);
    if (!mesh.success) return null;
    const positions: number[] = [];
    for (const point of mesh.value.points) positions.push(point.x, point.y, 0);
    const path: string[] = [cut.name, "garment", cut.name, "panel", panel];
    resources.push({ type: "geometry", path, property: "attributes/POSITION", value: positions },
      { type: "geometry", path, property: "indices", value: mesh.value.triangles });
  }
  return resources;
}
