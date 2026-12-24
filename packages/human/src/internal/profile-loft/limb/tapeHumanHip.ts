import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { tapeHumanPoints } from "./tapeHumanPoints";

/**
 * Level tape round the hip: the trunk and both thighs together, as a tailor
 * takes it where the buttocks stand out most.
 *
 * @param level Height of the tape in millimetres.
 * @param parts Sketches of the trunk and of the left leg. The right side reflects the left.
 */
export function tapeHumanHip(
  level: number,
  parts: readonly (readonly (readonly AutoMovieVector3Tuple[])[])[],
): number {
  const points: (readonly [number, number])[] = [];
  for (const rows of parts)
    for (let i: number = 1; i < rows.length; ++i)
      rows[i]!.forEach((to, k): void => {
        const from: AutoMovieVector3Tuple = rows[i - 1]![k]!;
        if ((from[1] < level) === (to[1] < level)) return;
        const share: number = (level - from[1]) / (to[1] - from[1]);
        const [x, z]: [number, number] = [from[0] + share * (to[0] - from[0]), from[2] + share * (to[2] - from[2])];
        points.push([x, z], [-x, z]);
      });
  return tapeHumanPoints(points);
}
