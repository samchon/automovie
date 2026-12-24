import type {
  IAutoMoviePopulationLayoutPath,
  IAutoMovieVector3,
  IAutoMovieWorldRoute,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { rotateVector } from "../rotation/quaternion";
import { prepareSpatialPath } from "../spatial-path/prepareSpatialPath";
import type { IPopulationCourse } from "./IPopulationCourse";

/**
 * Measure the course of a layout in the frame of the population.
 *
 * @param local Brings a point of a route from the world into that frame.
 * @returns A course without length for one that stays on its first point or that
 *   turns back on itself, and null for a route that is not among the routes.
 */
export function populationCourse(
  along: IAutoMoviePopulationLayoutPath["along"],
  routes: readonly IAutoMovieWorldRoute[],
  local: (point: { x: number; z: number }) => IAutoMovieVector3,
): IPopulationCourse | null {
  if ("radius" in along) {
    const { radius, from, to } = along;
    const side: number = Math.sign(to - from);
    const length: number = (radius * Math.abs(to - from) * Math.PI) / 180;
    return {
      length,
      closed: Math.abs(to - from) === 360,
      at: (distance) => {
        const share: number = length === 0 ? 0 : distance / length;
        const angle: number = ((from + (to - from) * share) * Math.PI) / 180;
        const x: number = sinBinary64(angle);
        const z: number = cosBinary64(angle);
        return {
          position: { x: x * radius, y: 0, z: z * radius },
          direction: { x: z * side, z: -x * side },
        };
      },
    };
  }
  const line: Pick<
    IAutoMoviePopulationLayoutPath.ILine,
    "points" | "join" | "closed" | "deviation"
  > = "route" in along
    ? {
        points: (
          routes.find(({ id }): boolean => id === along.route)?.waypoints ?? []
        ).map(local),
        join: "straight",
      }
    : along;
  const first: IAutoMovieVector3 | undefined = line.points[0];
  if (first === undefined) return null;
  // A point that is stated twice in a row adds no way.
  const points: IAutoMovieVector3[] = line.points.filter(
    (point, i): boolean => i === 0 || !same(point, line.points[i - 1]!),
  );
  while (line.closed && points.length > 1 && same(points.at(-1)!, first))
    points.pop();
  const path = points.length > 1 ? prepareSpatialPath({ ...line, points }) : null;
  if (path === null)
    return {
      length: 0,
      closed: false,
      at: () => ({ position: { ...first }, direction: { x: 0, z: 0 } }),
    };
  return {
    length: path.length,
    closed: line.closed === true,
    at: (distance) => {
      const { position, rotation } = path.at(distance);
      const { x, z } = rotateVector(rotation, { x: 0, y: 0, z: 1 });
      const plan: number = Math.sqrt(x * x + z * z);
      return {
        position,
        direction: plan === 0 ? { x: 0, z: 0 } : { x: x / plan, z: z / plan },
      };
    },
  };
}

function same(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z;
}
