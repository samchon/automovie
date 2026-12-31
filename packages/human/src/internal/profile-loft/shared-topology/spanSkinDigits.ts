import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanSkinManifold } from "./HumanSkinManifold";
import { rotateSkinLoop } from "./rotateSkinLoop";

/** Pick opposite ends of the palm or forefoot along the span of the
 * outer digit roots. The bridges then cross the thickness of the web.
 */
export function spanSkinDigits(
  builder: HumanSkinManifold,
  loop: readonly number[],
  first: AutoMovieVector3Tuple,
  last: AutoMovieVector3Tuple,
): number[] {
  const dx: number = first[0] - last[0];
  const dy: number = first[1] - last[1];
  const dz: number = first[2] - last[2];
  const half: number = loop.length / 2;
  let start: number = 0;
  let span: number = -Infinity;
  for (let i: number = 0; i < half; ++i) {
    const a: number = loop[i]!;
    const b: number = loop[i + half]!;
    const along: number =
      dx * (builder.getX(a) - builder.getX(b)) +
      dy * (builder.getY(a) - builder.getY(b)) +
      dz * (builder.getZ(a) - builder.getZ(b));
    if (Math.abs(along) > span) {
      span = Math.abs(along);
      start = along > 0 ? i : i + half;
    }
  }
  return rotateSkinLoop(loop, start);
}
