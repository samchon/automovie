import type {
  IAutoMovieMeshTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pushFlatTriangle } from "../mesh-building/pushFlatTriangle";
import { add } from "../vectors/vector3/add";
import { addScaled } from "../vectors/vector3/addScaled";
import { cross } from "../vectors/vector3/cross";
import { distance } from "../vectors/vector3/distance";
import { dot } from "../vectors/vector3/dot";
import { normalize } from "../vectors/vector3/normalize";
import { subtract } from "../vectors/vector3/subtract";
import type { INetLine } from "./INetLine";

/**
 * Draw a rectangular thread along a string, with a cap on each end that is open.
 *
 * Two straight lengths meet in the plane that halves their turn, where the section is as
 * much larger as keeps each of them at its width and depth. The offset of a station only
 * shears the thread.
 */
export function pushNetString(
  mesh: IAutoMovieMeshTarget, { closed, stations, normals }: INetLine, width: number, depth: number,
): void {
  const ways: readonly IAutoMovieVector3[] = stations.slice(1).map(({ point }, i) => {
    const way: IAutoMovieVector3 = normalize(subtract(point, stations[i]!.point));
    if (!way.x && !way.y && !way.z) throw new RangeError("Collapsed net string");
    return way;
  });
  const last: number = stations.length - 1;
  const sections: readonly Section[] = stations.map(({ point, offset }, i): Section => {
    const before: number = i > 0 ? i - 1 : closed ? last - 1 : 0;
    const after: number = i < last ? i : closed ? 0 : last - 1;
    const on: IAutoMovieVector3 = ways[after]!;
    const run: IAutoMovieVector3 = normalize(add(ways[before]!, on));
    const across: IAutoMovieVector3 = normalize(cross(normalize(add(normals[before]!, normals[after]!)), run));
    const front: IAutoMovieVector3 = cross(run, across);
    const side: number = width / 2 / square(on, across);
    const reach: number = 1 / square(on, front);
    if (!(side < Infinity && reach < Infinity) || !(dot(run, on) > 0))
      throw new RangeError("A net string doubles back");
    const corner = (left: number, high: number): IAutoMovieVector3 =>
      addScaled(addScaled(point, across, left * side), front, offset + high * depth / 2 * reach);
    return [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
  });
  if (!closed) {
    const [a, b, c, d] = sections[0]!;
    quad(d, c, b, a);
  }
  for (let i: number = 1; i <= last; ++i) {
    const [before, after] = [sections[i - 1]!, sections[i]!];
    for (let j: number = 0; j < 4; ++j) {
      const k: number = (j + 1) % 4;
      quad(before[j]!, before[k]!, after[k]!, after[j]!);
    }
  }
  if (!closed) quad(...sections[last]!);

  function quad(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    c: IAutoMovieVector3,
    d: IAutoMovieVector3,
  ): void {
    const x: number = distance(a, b);
    const y: number = distance(a, d);
    pushFlatTriangle(mesh, [[a, 0, 0], [b, x, 0], [c, x, y]]);
    pushFlatTriangle(mesh, [[a, 0, 0], [c, x, y], [d, 0, y]]);
  }
}

type Section = readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];

/** How long a unit vector is as seen along a direction. */
function square(way: IAutoMovieVector3, axis: IAutoMovieVector3): number {
  const lean: number = dot(way, axis);
  return Math.sqrt(Math.max(0, 1 - lean * lean));
}
