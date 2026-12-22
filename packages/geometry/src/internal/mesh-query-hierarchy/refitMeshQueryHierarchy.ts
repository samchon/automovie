import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

export function refitMeshQueryHierarchy<
  T extends IAutoMovieMeshQueryHierarchy.IEntry,
  U extends IAutoMovieMeshQueryHierarchy.IEntry,
>(
  source: IAutoMovieMeshQueryHierarchy<T>,
  replace: (entry: T) => U,
): IAutoMovieMeshQueryHierarchy<U> {
  if (source.type === "leaf") {
    const src: T[] = source.triangles;
    const len: number = src.length;
    const triangles: U[] = new Array<U>(len);
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (let i: number = 0; i < len; ++i) {
      const entry: U = replace(src[i]!);
      triangles[i] = entry;
      const el: number[] = entry.low;
      const eh: number[] = entry.high;
      const lx: number = el[0]!;
      const ly: number = el[1]!;
      const lz: number = el[2]!;
      const hx: number = eh[0]!;
      const hy: number = eh[1]!;
      const hz: number = eh[2]!;
      if (lx < minX) minX = lx;
      if (ly < minY) minY = ly;
      if (lz < minZ) minZ = lz;
      if (hx > maxX) maxX = hx;
      if (hy > maxY) maxY = hy;
      if (hz > maxZ) maxZ = hz;
    }
    return {
      type: "leaf",
      low: [minX, minY, minZ],
      high: [maxX, maxY, maxZ],
      triangles,
    };
  }

  const left: IAutoMovieMeshQueryHierarchy<U> = refitMeshQueryHierarchy(
    source.left,
    replace,
  );
  const right: IAutoMovieMeshQueryHierarchy<U> = refitMeshQueryHierarchy(
    source.right,
    replace,
  );
  const ll: number[] = left.low;
  const rl: number[] = right.low;
  const lh: number[] = left.high;
  const rh: number[] = right.high;
  return {
    type: "branch",
    low: [
      ll[0]! < rl[0]! ? ll[0]! : rl[0]!,
      ll[1]! < rl[1]! ? ll[1]! : rl[1]!,
      ll[2]! < rl[2]! ? ll[2]! : rl[2]!,
    ],
    high: [
      lh[0]! > rh[0]! ? lh[0]! : rh[0]!,
      lh[1]! > rh[1]! ? lh[1]! : rh[1]!,
      lh[2]! > rh[2]! ? lh[2]! : rh[2]!,
    ],
    left,
    right,
  };
}
