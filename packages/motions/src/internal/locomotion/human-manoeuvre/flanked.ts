import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A way by the flank: along the target line's front to the member's own file,
 * at the depth it stands at, then straight up into its place; the corner is
 * left out where either leg is empty. Files march to a flank and front on the
 * line, as the drill deploys a column ("the platoons of a column file
 * separately to a flank ... for the purposes of firing or deploying", each
 * division halting and fronting on the line: Rules and Regulations for the
 * Formations and Movements of the Militia of Lower-Canada, c. 1814, after
 * Dundas 1792).
 */
export function flanked(
  heading: number,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieVector3[] {
  // The target frame's lateral axis, its right: (-cos h, 0, sin h).
  const radians: number = (heading * Math.PI) / 180;
  const lx: number = -Math.cos(radians);
  const lz: number = Math.sin(radians);
  const across: number = (to.x - from.x) * lx + (to.z - from.z) * lz;
  const corner: IAutoMovieVector3 = {
    x: from.x + across * lx,
    y: 0,
    z: from.z + across * lz,
  };
  function empty(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
    return Math.hypot(a.x - b.x, a.z - b.z) < 1e-6;
  }
  return empty(from, corner) || empty(corner, to)
    ? [from, to]
    : [from, corner, to];
}
