import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

/**
 * Find the shapes whose bounds meet those of a query, touching ones too, in the order given.
 *
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): a tree over the bounds
 */
export function collisionIndex<T extends Pick<IAutoMovieEnvironmentCollisionShape, "bounds"> = IAutoMovieEnvironmentCollisionShape>(
  shapes: readonly T[],
): (query: IAutoMovieWorldBounds) => readonly T[] {
  interface IBranch {
    readonly bounds: IAutoMovieWorldBounds;
    readonly index: number;
    readonly children: readonly IBranch[];
  }
  const axes = ["x", "y", "z"] as const;
  const root = shapes.length
    ? build(shapes.map((_, i: number): number => i))
    : null;
  return (query: IAutoMovieWorldBounds): readonly T[] => {
    for (const key of axes)
      if (query.min[key] > query.max[key])
        throw new RangeError("Expected finite ordered world bounds");
    const stack: IBranch[] = root ? [root] : [];
    const hits: number[] = [];
    while (stack.length) {
      const branch = stack.pop()!;
      if (
        axes.some((key) => branch.bounds.min[key] > query.max[key] || branch.bounds.max[key] < query.min[key])
      )
        continue;
      if (branch.children.length) stack.push(...branch.children);
      else hits.push(branch.index);
    }
    return hits.sort((a: number, b: number): number => a - b).map(
      (i: number) => shapes[i]!,
    );
  };

  function build(indices: number[]): IBranch {
    const index: number = indices[0]!;
    const own: IAutoMovieWorldBounds = shapes[index]!.bounds;
    if (indices.length === 1) return { bounds: own, index, children: [] };
    const bounds: IAutoMovieWorldBounds = {
      min: { ...own.min },
      max: { ...own.max },
    };
    for (const i of indices) {
      const b = shapes[i]!.bounds;
      for (const axis of axes) {
        bounds.min[axis] = Math.min(bounds.min[axis], b.min[axis]);
        bounds.max[axis] = Math.max(bounds.max[axis], b.max[axis]);
      }
    }
    let axis: typeof axes[number] = "x";
    for (const key of axes)
      if (
        bounds.max[key] - bounds.min[key] >
        bounds.max[axis] - bounds.min[axis]
      )
        axis = key;
    indices.sort(
      (i: number, j: number): number => shapes[i]!.bounds.min[axis] - shapes[j]!.bounds.min[axis],
    );
    const middle: number = Math.floor(indices.length / 2);
    return {
      bounds,
      index,
      children: [build(indices.slice(0, middle)), build(indices.slice(middle))],
    };
  }
}
