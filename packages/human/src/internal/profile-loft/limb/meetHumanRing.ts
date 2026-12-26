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
  const [outX, outZ]: [number, number] = [-AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)];
  let far: number = 0;
  ring.forEach(([x, z], i) => {
    const [nextX, nextZ]: readonly [number, number] = ring[(i + 1) % ring.length]!;
    // How far both ends of the chord lie beside the way out, and along it.
    const [aside, nextAside]: [number, number] = [(x - left) * outZ - (z - ahead) * outX, (nextX - left) * outZ - (nextZ - ahead) * outX];
    if (aside < 0 === nextAside < 0) return;
    const share: number = aside / (aside - nextAside);
    far = Math.max(far, (x + share * (nextX - x) - left) * outX + (z + share * (nextZ - z) - ahead) * outZ);
  });
  return [left + far * outX, height, ahead + far * outZ];
}
