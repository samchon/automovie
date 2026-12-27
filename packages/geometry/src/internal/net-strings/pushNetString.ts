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
 * shears the thread. No plane halves the turn of a string that doubles back, so it ends
 * square there and begins anew.
 *
 * @returns At how many places it doubles back.
 */
export function pushNetString(
  mesh: IAutoMovieMeshTarget, { closed, stations, normals }: INetLine, width: number, depth: number,
): number {
  const ways: readonly IAutoMovieVector3[] = stations.slice(1).map(
    ({ point }, i) => {
      const way: IAutoMovieVector3 = normalize(
        subtract(point, stations[i]!.point),
      );
      if (!way.x && !way.y && !way.z)
        throw new RangeError("Collapsed net string");
      return way;
    },
  );
  const last: number = stations.length - 1;
  /** The section between two of the lengths, or square across one of them. */
  const section = (
    i: number,
    before: number,
    after: number,
  ): Section | null => {
    const { point, offset } = stations[i]!;
    const on: IAutoMovieVector3 = ways[after]!;
    const run: IAutoMovieVector3 = normalize(add(ways[before]!, on));
    const across: IAutoMovieVector3 = normalize(
      cross(normalize(add(normals[before]!, normals[after]!)), run),
    );
    const front: IAutoMovieVector3 = cross(run, across);
    const side: number = width / 2 / unitSeen(on, across);
    const reach: number = 1 / unitSeen(on, front);
    if (!(side < Infinity &&
      reach < Infinity) || !(dot(run, on) >
      0))
      return null;
    const corner = (left: number, high: number): IAutoMovieVector3 =>
      addScaled(
        addScaled(point, across, left * side),
        front,
        offset + high * depth / 2 * reach,
      );
    return [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
  };
  const square = (i: number, way: number): Section => {
    const across: Section | null = section(i, way, way);
    if (!across) throw new RangeError("A net string runs across its panel");
    return across;
  };
  /** What two lengths share at each station; none where the string ends or doubles back. */
  const shared: readonly (Section | null)[] = stations.map((_, i) =>
    i > 0 && i < last
      ? section(i, i - 1, i)
      : closed
        ? section(i, last - 1, 0)
        : null,
  );
  for (let i: number = 1; i <= last; ++i) {
    const before: Section = shared[i - 1] ?? square(i - 1, i - 1);
    const after: Section = shared[i] ?? square(i, i - 1);
    if (!shared[i - 1]) {
      const [a, b, c, d] = before;
      quad(d, c, b, a);
    }
    for (let j: number = 0; j < 4; ++j) {
      const k: number = (j + 1) % 4;
      quad(before[j]!, before[k]!, after[k]!, after[j]!);
    }
    if (!shared[i]) quad(...after);
  }
  return shared.slice(1).filter((each) => !each).length - (closed ? 0 : 1);

  function quad(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    c: IAutoMovieVector3,
    d: IAutoMovieVector3,
  ): void {
    const x: number = distance(a, b);
    const y: number = distance(a, d);
    pushFlatTriangle(mesh, [
      [a, 0, 0],
      [b, x, 0],
      [c, x, y],
    ]);
    pushFlatTriangle(mesh, [
      [a, 0, 0],
      [c, x, y],
      [d, 0, y],
    ]);
  }
}

type Section = readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];

/** How long a unit vector is as seen along a direction. */
function unitSeen(way: IAutoMovieVector3, axis: IAutoMovieVector3): number {
  const lean: number = dot(way, axis);
  return Math.sqrt(Math.max(0, 1 - lean * lean));
}
