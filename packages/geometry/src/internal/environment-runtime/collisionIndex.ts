import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";

/**
 * Find the shapes whose bounds meet those of a query, touching ones too, in the order given.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): a tree over the bounds
 */
export function collisionIndex<T extends Pick<IAutoMovieEnvironmentCollisionShape, "bounds"> = IAutoMovieEnvironmentCollisionShape>(
  shapes: readonly T[],
): (query: IAutoMovieWorldBounds) => readonly T[] {
  interface IEntry extends IAutoMovieMeshQueryHierarchy.IEntry {
    readonly index: number;
  }
  const root: IAutoMovieMeshQueryHierarchy<IEntry> = buildMeshQueryHierarchy(
    shapes.map(({ bounds: { min, max } }, index): IEntry => {
      const low: number[] = [min.x, min.y, min.z];
      // Any point of a box can order it.
      return { index, low, high: [max.x, max.y, max.z], centre: low };
    }),
  );
  return ({ min, max }: IAutoMovieWorldBounds): readonly T[] => {
    for (const key of ["x", "y", "z"] as const)
      if (min[key] > max[key])
        throw new RangeError("Expected finite ordered world bounds");
    const meets = ({ low, high }: Pick<IEntry, "low" | "high">): boolean =>
      low[0]! <= max.x && high[0]! >= min.x &&
      low[1]! <= max.y && high[1]! >= min.y &&
      low[2]! <= max.z && high[2]! >= min.z;
    const stack: IAutoMovieMeshQueryHierarchy<IEntry>[] = [root];
    const hits: number[] = [];
    while (stack.length) {
      const node = stack.pop()!;
      if (!meets(node)) continue;
      if (node.type === "branch") stack.push(node.left, node.right);
      else for (const entry of node.triangles)
        if (meets(entry)) hits.push(entry.index);
    }
    return hits.sort((a: number, b: number): number => a - b).map(
      (i: number) => shapes[i]!,
    );
  };
}
