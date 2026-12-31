import type { IAutoMovieStagedLoose } from "@automovie/interface";

import type { ILooseBlock } from "./ILooseBlock";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseShape } from "./ILooseShape";

/**
 * The points of a loose part from a block on. A new point lies at rest at the weighted mean
 * of those it comes from. Without a block it is the part as the rig states it.
 */
export function layLooseShape(
  matter: ILooseMatter,
  before: ILooseShape | null,
  block: ILooseBlock | null,
  width: number,
): ILooseShape {
  if (!before || !block)
    return { rest: matter.rest, cells: cellsOf(matter), size: matter.type === "cord" ? 2 : matter.type === "sheet" ? 3 : 4 };
  const cells: ArrayLike<number> = block.cells ?? before.cells;
  if (!block.from) return cells === before.cells ? before : { rest: before.rest, cells, size: before.size };
  const { points, weights }: IAutoMovieStagedLoose.IOrigins = block.from;
  const rest: Float64Array = new Float64Array(3 * block.points);
  for (let point: number = 0; point < block.points; ++point) {
    const place: number = 3 * point;
    const first: number = width * point;
    for (let at: number = first; at < first + width; ++at) {
      const source: number = 3 * points[at]!;
      const weight: number = weights[at]!;
      for (let axis: number = 0; axis < 3; ++axis)
        rest[place +
          axis] =
          rest[place +
          axis]! + weight * before.rest[source +
          axis]!;
    }
  }
  return cells === before.cells ? { ...before, rest } : { rest, cells, size: before.size };
}

/** The cells of the rig. A cord joins its points in their order, and a closed one joins the last to the first. */
function cellsOf(matter: ILooseMatter): ArrayLike<number> {
  if (matter.type === "sheet") return matter.triangles;
  if (matter.type === "volume") return matter.tetrahedra;
  const count: number = matter.rest.length / 3;
  return Array.from({ length: matter.closed ? count : count - 1 }, (_, point) => [point, (point + 1) % count]).flat();
}
