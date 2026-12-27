import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { leastRows } from "../unknown-measures/leastRows";

/**
 * One dilation mode per measured path. At shared vertices the modes add,
 * so every equation sees the effect of every other hold. Report the first
 * unsatisfied equation, including incompatible or collapsed paths.
 */
export function holdPatchLengths(
  points: number[][], paths: readonly number[][], metres: readonly number[],
): number {
  if (!paths.length) return -1;
  const original = new Map<number, number[]>();
  const length = (path: number[]): number => {
    let total = 0;
    for (let i = 1; i < path.length; ++i) {
      const a = points[path[i - 1]!]!, b = points[path[i]!]!;
      total += hypotBinary64(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
    }
    return total;
  };
  const modes = paths.map((path, i) => {
    const ids = new Set(path);
    const centre = [0, 0, 0];
    for (const id of ids) {
      original.set(id, points[id]!.slice(0, 3));
      for (let k = 0; k < 3; ++k) centre[k]! += points[id]![k]! / ids.size;
    }
    const span = length(path);
    const scale = span > 0 ? 2 * (1 + metres[i]! / span) : 0;
    return { ids, centre, scale };
  });
  function residual(at: readonly number[]): number[] {
    for (const [id, xyz] of original)
      for (let k = 0; k < 3; ++k) points[id]![k] = xyz[k]!;
    modes.forEach(({ ids, centre, scale }, i) => {
      const shift = scale * (at[i]! - 0.5);
      for (const id of ids) {
        const xyz = original.get(id)!;
        for (let k = 0; k < 3; ++k)
          points[id]![k]! += shift * (xyz[k]! - centre[k]!);
      }
    });
    return paths.map((path, i) => length(path) - metres[i]!);
  }
  const at = leastRows(
    residual,
    paths.map(() => 0.5),
    1e-10,
  );
  return residual(at).findIndex((value) => Math.abs(value) > 1e-9);
}
