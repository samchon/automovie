import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { AutoMovieCorePhysicalBipedPressure } from "../../physics/contact/AutoMovieCorePhysicalBipedPressure";
import type { AutoMovieCorePhysicalIcpController } from "../../physics/solver/AutoMovieCorePhysicalIcpController";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { preparePhysicalIcpControllerUpdate } from "../icp-controller/preparePhysicalIcpControllerUpdate";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";

export function preparePhysicalBipedPressureCompute(
  prepared: AutoMovieCorePhysicalBipedPressure.IPrepareInput,
): (
  input: AutoMovieCorePhysicalBipedPressure.IInput,
) => AutoMovieCorePhysicalBipedPressure.IResult {
  const update: (
    input: AutoMovieCorePhysicalIcpController.IInput,
  ) => AutoMovieCorePhysicalIcpController.IResult =
    preparePhysicalIcpControllerUpdate({ dt: prepared.dt });
  function map(
    p: AutoMovieCorePhysicalIcpPlannerTools.IFloor,
  ): AutoMovieCorePhysicalPlanarPolygon.IPoint {
    return {
      x: p.x,
      y: p.z,
    };
  }
  return (
    input: AutoMovieCorePhysicalBipedPressure.IInput,
  ): AutoMovieCorePhysicalBipedPressure.IResult => {
    const support: AutoMovieCorePhysicalPlanarPolygon.IPoint[] = planarPolygonHull(
      input.outlines.flatMap(
        (
          outline: readonly IAutoMovieVector3[],
        ): AutoMovieCorePhysicalPlanarPolygon.IPoint[] =>
          outline.map(map),
      ),
    );
    const result: AutoMovieCorePhysicalIcpController.IResult =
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
