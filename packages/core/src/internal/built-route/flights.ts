import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IConnectorGeometry } from "./IConnectorGeometry";
import { RAISED } from "./RAISED";
import { greatestWidth } from "./greatestWidth";

/**
 * The plan footprints of one connector's route segments raised above a
 * surface: segments that climb more than a micrometre above the surface's
 * height at either end, each a rectangle as wide as the run's widest section
 * over it. A level passage at floor height, and a vertical lift shaft with no
 * plan length, cut nothing.
 */
export function flights(
  { connector, lengths }: IConnectorGeometry,
  ground: (x: number, z: number) => number,
): IAutoMovieVector3[][] {
  const route: readonly IAutoMovieVector3[] = connector.route;
  const total: number = lengths[lengths.length - 1]!;
  const rings: IAutoMovieVector3[][] = [];
  for (let index: number = 1; index < route.length; ++index) {
    const a: IAutoMovieVector3 = route[index - 1]!;
    const b: IAutoMovieVector3 = route[index]!;
    const dx: number = b.x - a.x;
    const dz: number = b.z - a.z;
    const run: number = Math.hypot(dx, dz);
    if (run === 0) continue;
    const raised: boolean =
      a.y - ground(a.x, a.z) > RAISED ||
      b.y - ground(b.x, b.z) > RAISED;
    if (!raised) continue;
    const half: number =
      greatestWidth(
        connector,
        lengths[index - 1]! / total,
        lengths[index]! / total,
      ) / 2;
    const nx: number = (-dz / run) * half;
    const nz: number = (dx / run) * half;
    rings.push([
      { x: a.x - nx, y: 0, z: a.z - nz },
      { x: b.x - nx, y: 0, z: b.z - nz },
      { x: b.x + nx, y: 0, z: b.z + nz },
      { x: a.x + nx, y: 0, z: a.z + nz },
    ]);
  }
  return rings;
}
