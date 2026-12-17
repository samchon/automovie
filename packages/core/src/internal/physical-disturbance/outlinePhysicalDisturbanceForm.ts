import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";

export function outlinePhysicalDisturbanceForm(
  foot: AutoMovieCorePhysicalDisturbanceForm.Foot,
): AutoMovieCorePhysicalIcpPlannerTools.IFloor[] {
  const world: (
    p: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieCorePhysicalIcpPlannerTools.IFloor =
    preparePlanarPolygonWorld(foot.frame);
  return foot.polygon.map(
    (
      p: AutoMovieCorePhysicalPlanarPolygon.IPoint,
    ): AutoMovieCorePhysicalIcpPlannerTools.IFloor =>
      world(p),
  );
}
