import type { IHumanHarmonicProfile } from "./IHumanHarmonicProfile";

/**
 * Count identical signed corner evaluations across patches of one rest mesh.
 *
 * The caller owns the table for a single generation of positions and welds.
 * Original ordered indices retain the arithmetic used at a split seam. Each
 * patch contributes at most one repeat per key against preceding patches.
 * The diagnostic budget bounds retained keys independently of mesh size.
 * On overflow, record every untracked visit. Duplicate and shared counts
 * then give lower bounds. Timings include the cost of observing each corner.
 */
export function createHumanHarmonicProfile(
  seen: Map<string, symbol>,
  maximumKeys: number = 524_288,
): IHumanHarmonicProfile {
  const counts: Record<string, number> = {
    harmonicScans: 0,
    harmonicTriangles: 0,
    harmonicCorners: 0,
    harmonicSharedCorners: 0,
    harmonicDuplicateCorners: 0,
    harmonicUntrackedCorners: 0,
    harmonicCornersTruncated: 0,
  };
  return {
    patches: 0,
    unknowns: 0,
    edges: 0,
    solves: 0,
    iterations: 0,
    counts,
    onPatch(triangles: number): (origin: number, a: number, b: number) => void {
      ++counts.harmonicScans!;
      counts.harmonicTriangles! += triangles;
      const patch: symbol = Symbol();
      return (origin: number, a: number, b: number): void => {
        ++counts.harmonicCorners!;
        const key: string = `${origin},${a},${b}`;
        const previous: symbol | undefined = seen.get(key);
        if (previous === patch) ++counts.harmonicDuplicateCorners!;
        else if (previous === undefined && seen.size >= maximumKeys) {
          ++counts.harmonicUntrackedCorners!;
          counts.harmonicCornersTruncated = 1;
        } else {
          if (previous !== undefined) ++counts.harmonicSharedCorners!;
          seen.set(key, patch);
        }
      };
    },
  };
}
