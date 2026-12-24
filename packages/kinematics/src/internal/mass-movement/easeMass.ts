import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelPhase } from "./ILevelPhase";

/**
 * Tell how a free mass answers a force: `a = (m + K)^-1 F`, `K` what moves along with it.
 *
 * `m + K` is symmetric and positive, so the products of its rows divide by a number
 * above 0.
 */
export function easeMass(
  mass: number,
  resists: ILevelPhase["resists"],
  force: Vector,
): Vector {
  if (!resists) return V.scale(force, 1 / mass);
  const [a, b, c]: readonly Vector[] = resists.map(([x, y, z], row) => ({
    x: x! + (row === 0 ? mass : 0),
    y: y! + (row === 1 ? mass : 0),
    z: z! + (row === 2 ? mass : 0),
  }));
  const [ab, bc, ca]: readonly Vector[] = [
    V.cross(a!, b!),
    V.cross(b!, c!),
    V.cross(c!, a!),
  ];
  const whole: number = V.dot(a!, bc!);
  return V.scale(
    V.addScaled(V.addScaled(V.scale(bc!, force.x), ca!, force.y), ab!, force.z),
    1 / whole,
  );
}
