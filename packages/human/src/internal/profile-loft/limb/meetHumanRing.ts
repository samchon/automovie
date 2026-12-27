import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Point of a level outline in a direction from a point inside it, at that point's height.
 *
 * @param ring The outline of a left limb, to the left and to the front. Each way out from the point crosses it once.
 * @param turn Direction in degrees, 0 to the middle of the body and 90 to the front.
 */
export function meetHumanRing(
  ring: readonly (readonly [left: number, ahead: number])[], [left, height, ahead]: AutoMovieVector3Tuple, turn: number,
): AutoMovieVector3Tuple {
  const angle: number = turn * Math.PI / 180;
  const [outX, outZ]: [number, number] = [
    -AutoMovieGeometryMath.cos(angle),
    AutoMovieGeometryMath.sin(angle),
  ];
  let far: number = 0;
  if (!ring.length) return [left, height, ahead];
  const project = ([x, z]: readonly [number, number]): number => (x -
    left) * outZ -
    (z -
    ahead) * outX;
  const first: number = project(ring[0]!);
  let aside: number = first;
  for (let i: number = 0; i < ring.length; ++i) {
    const next: number = i + 1 === ring.length ? first : project(ring[i + 1]!);
    if ((aside < 0) !== (next < 0)) {
      const [x, z] = ring[i]!;
      const [nextX, nextZ] = ring[(i + 1) % ring.length]!;
      const share: number = aside / (aside - next);
      far =
        Math.max(far, (x + share * (nextX - x) - left) * outX + (z + share * (nextZ - z) - ahead) * outZ);
    }
    aside = next;
  }
  return [left + far * outX, height, ahead + far * outZ];
}
