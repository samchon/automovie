import type { AutoMovieEnginePhysicalIcpPlanner } from "../../physics/AutoMovieEnginePhysicalIcpPlanner";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";
import { preparePlanarPolygonProject } from "../planar-polygon/preparePlanarPolygonProject";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { shrinkPlanarPolygon } from "../planar-polygon/shrinkPlanarPolygon";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "./PHYSICAL_ICP_PLANNER_DEFAULTS";
import { midPhysicalIcpPlannerToolsFeet } from "./midPhysicalIcpPlannerToolsFeet";
import { transferPhysicalIcpPlanner } from "./transferPhysicalIcpPlanner";

export function toPhysicalIcpPlannerStanding(input: AutoMovieEnginePhysicalIcpPlanner.IToStandingInput): AutoMovieEnginePhysicalIcpPlanner.ITransferPlan {
  const p: AutoMovieEnginePhysicalIcpPlanner.IParameters = {
    ...PHYSICAL_ICP_PLANNER_DEFAULTS,
    ...input.parameters,
  };
  const { left, right } = input.feet;
  const toLeft: (
    point: AutoMovieEnginePhysicalPlanarPolygon.ILocalPoint,
  ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonLocal(left.frame);
  const fromRight: (
    point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
    preparePlanarPolygonWorld(right.frame);
  const support: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = planarPolygonHull([
    ...left.polygon,
    ...right.polygon.map(
      (v: AutoMovieEnginePhysicalPlanarPolygon.IPoint): AutoMovieEnginePhysicalPlanarPolygon.IPoint =>
        toLeft(fromRight(v)),
    ),
  ]);
  const hold: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = preparePlanarPolygonWorld(
    left.frame,
  )(
    preparePlanarPolygonProject(
      shrinkPlanarPolygon(support, p.holdShrink),
    )(toLeft(input.center)),
  );
  const soles: AutoMovieEnginePhysicalIcpPlanner.ISoles = {
    left: left.frame,
    right: right.frame,
  };
  const middle: AutoMovieEnginePhysicalPlanarPolygon.IFrame = midPhysicalIcpPlannerToolsFeet(
    left.frame,
    right.frame,
    {
      origin: { x: 0, z: 0 },
      forward: { x: 1, z: 0 },
    },
  );
  function distance(frame: AutoMovieEnginePhysicalPlanarPolygon.IFrame): number {
    return Math.hypot(
      input.desired.x - frame.origin.x,
      input.desired.z - frame.origin.z,
    );
  }
  const initial: AutoMovieEnginePhysicalIcpPlanner.IAttachment =
    distance(middle) <
    distance(input.support === "left" ? soles.left : soles.right)
      ? "midFeet"
      : input.support;
  const rest: AutoMovieEnginePhysicalIcpPlannerTools.IState = {
    position: hold,
    velocity: { x: 0, z: 0 },
  };
  return transferPhysicalIcpPlanner(p, soles, middle, initial, rest, rest);
}
