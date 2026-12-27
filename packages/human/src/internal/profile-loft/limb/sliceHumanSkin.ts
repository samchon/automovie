import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Points of a level section through sketches in a common frame.
 *
 * @param level Height of the section in millimetres.
 * @param parts Sketches already facing the right way.
 * @param reflected Sketches drawn in the mirror. By default each part supplies both sides.
 * @returns Left and forward of each point.
 */
export function sliceHumanSkin(
  level: number,
  parts: readonly Rows[],
  reflected: readonly Rows[] = parts,
): (readonly [number, number])[] {
  const points: (readonly [number, number])[] = [];
  const cut = (rows: Rows, side: 1 | -1, both: boolean): void => {
    for (let i: number = 1; i < rows.length; ++i)
      rows[i]!.forEach((to, k): void => {
        const from: AutoMovieVector3Tuple = rows[i - 1]![k]!;
        if ((from[1] < level) === (to[1] < level)) return;
        const share: number = (level - from[1]) / (to[1] - from[1]);
        const [x, z]: [number, number] = [from[0] + share * (to[0] - from[0]), from[2] + share * (to[2] - from[2])];
        points.push([side * x, z]);
        if (both) points.push([-x, z]);
      });
  };
  for (const rows of parts) cut(rows, 1, reflected.includes(rows));
  for (const rows of reflected) if (!parts.includes(rows)) cut(rows, -1, false);
  return points;
}

type Rows = readonly (readonly AutoMovieVector3Tuple[])[];
