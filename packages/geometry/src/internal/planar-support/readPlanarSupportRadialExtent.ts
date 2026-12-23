import type { AutoMovieGeometryPlanarSupport } from "../../kinematics/inverse/AutoMovieGeometryPlanarSupport";

/** The shell's vertical reach below the lower axis endpoint. */
export function readPlanarSupportRadialExtent(
  link: AutoMovieGeometryPlanarSupport.ILink,
  sine: number,
): number {
  return link.radius * (link.type === "capsule" ? 1 : Math.abs(sine));
}
