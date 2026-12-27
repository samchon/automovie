import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Height of the highest skin straight over a place, in the unit of the sketches, or null
 * where none lies over it.
 *
 * @param parts Sketches of closed rows, each part with as many points in every row.
 * @param place Left and forward.
 */
export function topHumanSkin(
  parts: readonly (readonly (readonly AutoMovieVector3Tuple[])[])[], [x, z]: readonly [left: number, forward: number],
): number | null {
  let top: number | null = null;
  const over = (
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    c: AutoMovieVector3Tuple,
  ): void => {
    const [bx, bz, cx, cz, px, pz]: number[] = [
      b[0] - a[0],
      b[2] - a[2],
      c[0] - a[0],
      c[2] - a[2],
      x - a[0],
      z - a[2],
    ];
    const area: number = bx! * cz! - cx! * bz!;
    if (area === 0) return;
    const [u, v]: [number, number] = [
      (px! * cz! - cx! * pz!) / area,
      (bx! * pz! - px! * bz!) / area,
    ];
    if (u < 0 || v < 0 || u + v > 1) return;
    top =
      Math.max(top ?? -Infinity, a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]));
  };
  for (const rows of parts) for (let i: number = 1; i < rows.length; ++i) rows[i]!.forEach((
    point,
    k,
  ) => {
    const next: number = (k + 1) % rows[i]!.length;
    const [before, across]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [rows[i - 1]![k]!, rows[i]![next]!];
    over(before, point, across);
    over(before, across, rows[i - 1]![next]!);
  });
  return top;
}
