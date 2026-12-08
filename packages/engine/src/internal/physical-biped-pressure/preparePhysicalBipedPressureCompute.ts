import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEnginePhysicalBipedPressure } from "../../physics/AutoMovieEnginePhysicalBipedPressure";
import type { AutoMovieEnginePhysicalIcpController } from "../../physics/AutoMovieEnginePhysicalIcpController";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePhysicalIcpControllerUpdate } from "../icp-controller/preparePhysicalIcpControllerUpdate";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";

export function preparePhysicalBipedPressureCompute(
  prepared: AutoMovieEnginePhysicalBipedPressure.IPrepareInput,
): (input: AutoMovieEnginePhysicalBipedPressure.IInput) => AutoMovieEnginePhysicalBipedPressure.IResult {
  const update: (
    input: AutoMovieEnginePhysicalIcpController.IInput,
  ) => AutoMovieEnginePhysicalIcpController.IResult =
    preparePhysicalIcpControllerUpdate({ dt: prepared.dt });
  function map(
    p: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
  ): AutoMovieEnginePhysicalPlanarPolygon.IPoint {
    return {
      x: p.x,
      y: p.z,
    };
  }
  return (input: AutoMovieEnginePhysicalBipedPressure.IInput): AutoMovieEnginePhysicalBipedPressure.IResult => {
    const support: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = planarPolygonHull(
      input.outlines.flatMap(
        (outline: readonly IAutoMovieVector3[]): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] =>
          outline.map(map),
      ),
    );
    const result: AutoMovieEnginePhysicalIcpController.IResult =
    update({
      state: input.state,
      support,
      desired: input.desired
        ? map(input.desired.position)
        : {
            x:
              input.authored.center.x + input.authored.velocity.x / input.omega,
            y:
              input.authored.center.z + input.authored.velocity.z / input.omega,
          },
      desiredVelocity: input.desired
        ? map(input.desired.velocity)
        : { x: 0, y: 0 },
      capture: {
        x: input.center.x + input.velocity.x / input.omega,
        y: input.center.z + input.velocity.z / input.omega,
      },
      center: map(input.center),
      omega: input.omega,
    });
    return {
      pressure: { x: result.cop.x, y: prepared.floor, z: result.cop.y },
      pivot: { x: result.cmp.x, y: prepared.floor, z: result.cmp.y },
      converged: result.converged,
      state: result.state,
    };
  };
}
