import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalIcpPlanner } from "../../physics/solver/AutoMovieCorePhysicalIcpPlanner";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";
import { preparePlanarPolygonProject } from "../planar-polygon/preparePlanarPolygonProject";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { shrinkPlanarPolygon } from "../planar-polygon/shrinkPlanarPolygon";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "./PHYSICAL_ICP_PLANNER_DEFAULTS";
import { midPhysicalIcpPlannerToolsFeet } from "./midPhysicalIcpPlannerToolsFeet";
import { transferPhysicalIcpPlanner } from "./transferPhysicalIcpPlanner";

export function toPhysicalIcpPlannerStanding(
  input: AutoMovieCorePhysicalIcpPlanner.IToStandingInput,
): AutoMovieCorePhysicalIcpPlanner.ITransferPlan {
  const p: AutoMovieCorePhysicalIcpPlanner.IParameters = {
    ...PHYSICAL_ICP_PLANNER_DEFAULTS,
    ...input.parameters,
  };
  const { left, right } = input.feet;
  const toLeft: (
    point: AutoMovieCorePhysicalPlanarPolygon.ILocalPoint,
  ) => AutoMovieCorePhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonLocal(left.frame);
  const fromRight: (
    point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieCorePhysicalIcpPlannerTools.IFloor =
    preparePlanarPolygonWorld(right.frame);
  const support: AutoMovieCorePhysicalPlanarPolygon.IPoint[] = planarPolygonHull([
    ...left.polygon,
    ...right.polygon.map(
      (
        v: AutoMovieCorePhysicalPlanarPolygon.IPoint,
      ): AutoMovieCorePhysicalPlanarPolygon.IPoint =>
        toLeft(fromRight(v)),
    ),
  ]);
  const hold: AutoMovieCorePhysicalIcpPlannerTools.IFloor = preparePlanarPolygonWorld(
    left.frame,
  )(
    preparePlanarPolygonProject(
      shrinkPlanarPolygon(support, p.holdShrink),
    )(toLeft(input.center)),
  );
  const soles: AutoMovieCorePhysicalIcpPlanner.ISoles = {
    left: left.frame,
    right: right.frame,
  };
  const middle: AutoMovieCorePhysicalPlanarPolygon.IFrame = midPhysicalIcpPlannerToolsFeet(
    left.frame,
    right.frame,
    {
      origin: { x: 0, z: 0 },
      forward: { x: 1, z: 0 },
    },
  );
  function distance(frame: AutoMovieCorePhysicalPlanarPolygon.IFrame): number {
    return Math.hypot(
      input.desired.x - frame.origin.x,
      input.desired.z - frame.origin.z,
    );
  }
  const initial: AutoMovieCorePhysicalIcpPlanner.IAttachment =
    distance(middle) <
    distance(input.support === "left" ? soles.left : soles.right)
      ? "midFeet"
      : input.support;
  const rest: AutoMovieCorePhysicalIcpPlannerTools.IState = {
    position: hold,
    velocity: { x: 0, z: 0 },
  };
  return transferPhysicalIcpPlanner(p, soles, middle, initial, rest, rest);
}
