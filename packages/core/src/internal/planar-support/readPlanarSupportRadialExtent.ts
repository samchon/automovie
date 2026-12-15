import type { AutoMovieCorePlanarSupport } from "../../kinematics/inverse/AutoMovieCorePlanarSupport";

/** The shell's vertical reach below the lower axis endpoint. */
export function readPlanarSupportRadialExtent(
  link: AutoMovieCorePlanarSupport.ILink,
  sine: number,
): number {
  return link.radius * (link.type === "capsule" ? 1 : Math.abs(sine));
}
