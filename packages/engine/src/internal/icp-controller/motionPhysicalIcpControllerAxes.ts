import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { IPhysicalIcpControllerMotionAxesResult } from "./IPhysicalIcpControllerMotionAxesResult";

/**
 * Read the unit frame of the plan's motion.
 *
 * x runs along its rate and y = z × x (`Vector2dZUpFrame` l.140-158).
 */
export function motionPhysicalIcpControllerAxes(velocity: AutoMovieEnginePhysicalPlanarPolygon.IPoint): IPhysicalIcpControllerMotionAxesResult {
  const length: number = Math.hypot(velocity.x, velocity.y);
  const x: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
    x: velocity.x / length,
    y: velocity.y / length,
  };
  return { x, y: { x: -x.y, y: x.x } };
}
