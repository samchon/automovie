import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

export function refitMeshQueryHierarchy<
  T extends IAutoMovieMeshQueryHierarchy.IEntry,
  U extends IAutoMovieMeshQueryHierarchy.IEntry,
>(
  source: IAutoMovieMeshQueryHierarchy<T>,
  replace: (entry: T) => U,
): IAutoMovieMeshQueryHierarchy<U> {
  if (source.type === "leaf") {
    const triangles: U[] = source.triangles.map(replace);
    const low: number[] = [Infinity, Infinity, Infinity];
    const high: number[] = [-Infinity, -Infinity, -Infinity];
    for (const entry of triangles)
      for (let axis: number = 0; axis < 3; axis++) {
        low[axis] = Math.min(low[axis]!, entry.low[axis]!);
        high[axis] = Math.max(high[axis]!, entry.high[axis]!);
      }
    return { type: "leaf", low, high, triangles };
  }

  const left: IAutoMovieMeshQueryHierarchy<U> = refitMeshQueryHierarchy(
    source.left,
    replace,
  );
  const right: IAutoMovieMeshQueryHierarchy<U> = refitMeshQueryHierarchy(
    source.right,
    replace,
  );
  const low: number[] = [0, 1, 2].map((axis: number): number =>
    Math.min(left.low[axis]!, right.low[axis]!),
  );
  const high: number[] = [0, 1, 2].map((axis: number): number =>
    Math.max(left.high[axis]!, right.high[axis]!),
  );
  return { type: "branch", low, high, left, right };
}
