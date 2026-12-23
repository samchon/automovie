import type { AutoMovieGeometryPlanarSupport } from "../../kinematics/inverse/AutoMovieGeometryPlanarSupport";

/** An equivalent angle inside the unwrapped native interval, if there is one. */
export function liftPlanarSupportAngle(
  angle: number,
  bounds: AutoMovieGeometryPlanarSupport.IBounds,
  roundoff: number,
): number | undefined {
  const turn: number = 2 * Math.PI;
  const lifted: number = angle +
    turn * Math.ceil((bounds.minimum - angle - roundoff) / turn);
  return lifted <= bounds.maximum + roundoff ? lifted : undefined;
}
