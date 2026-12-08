import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";

export function outlinePhysicalDisturbanceForm(foot: AutoMovieEnginePhysicalDisturbanceForm.Foot): AutoMovieEnginePhysicalIcpPlannerTools.IFloor[] {
  const world: (
    p: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
    preparePlanarPolygonWorld(foot.frame);
  return foot.polygon.map(
    (p: AutoMovieEnginePhysicalPlanarPolygon.IPoint): AutoMovieEnginePhysicalIcpPlannerTools.IFloor =>
      world(p),
  );
}
