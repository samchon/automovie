import type { AutoMovieVector3Tuple } from "@automovie/interface";

type Rows = readonly (readonly AutoMovieVector3Tuple[])[];

/**
 * Read a level cut through sketches of level rows, before they are joined.
 *
 * @param level Height of the cut in millimetres.
 * @returns The outermost skin on the left, and the hindmost and foremost skin at a way from the middle of the body. Where the cut has
 * none they are infinite.
 */
export function readHumanSkinLevel(
  parts: readonly Rows[], level: number,
): { readonly outside: number; readonly at: (column: number) => readonly [back: number, front: number] } {
  const lines = parts.map((rows) => {
    const i: number = rows.findIndex((row, k) => k > 0 && (row[0]![1] < level) !== (rows[k - 1]![0]![1] < level));
    if (i < 0) return [];
    return rows[i]!.map((to, k): readonly [number, number] => {
      const from: AutoMovieVector3Tuple = rows[i - 1]![k]!;
      const share: number = (level - from[1]) / (to[1] - from[1]);
      return [from[0] + share * (to[0] - from[0]), from[2] + share * (to[2] - from[2])];
    });
  });
  return {
    outside: Math.max(...lines.flat().map(([x]) => x)),
    at: (column) => {
      const along: number[] = lines.flatMap((line) => line.flatMap(([x, z], k) => {
        const [next, on] = line[(k + 1) % line.length]!;
        return (x <= column) === (next <= column) ? [] : [z + (column - x) / (next - x) * (on - z)];
      }));
      return [Math.min(...along), Math.max(...along)];
    },
  };
}
