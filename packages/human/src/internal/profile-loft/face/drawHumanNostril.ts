import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanNose } from "./IHumanNose";

/** Finest cell as a share of the narrower axis of the opening (0.5 mm at 6 mm breadth). */
const DETAIL_SHARE: number = 0.5 / 6;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.35, 0.65];
const POINTS: number = 40;
/**
 * Sketches of the passage from below the nose up to its dome: how far out of the
 * underside each lies as a share of its length, and its size against the opening. The
 * passage widens inside the wing. The second one is the opening itself.
 */
const PASSAGE: readonly (readonly [out: number, size: number])[] = [[0.12, 0.8], [0, 1], [-0.1, 1], [-0.25, 1.06], [-0.4, 0.86]];
const ENDS: readonly [below: number, dome: number] = [0.24, -0.55];
/**
 * The opening is a drop: from its middle its breadth grows by this share towards the rear end and shrinks by it towards the front one.
 *
 * ESTIMATE: descriptions of the nostril name a broad round end behind and outside and a narrow one towards the tip. A broader front end
 * would leave a wing that is thinner there than its round rim.
 */
const DROP: number = 0.28;
/** Over the opening the passage follows the side of the nose to the midline, by this much for each millimetre. */
const LEAN: number = 0.15;

/**
 * Draw the passage of the left nostril. Its opening is a drop on the underside of the
 * nose, between the columella and the wing, and never reaches back to the upper lip. Its plane
 * turns about the rear end.
 */
export function drawHumanNostril({ half, long, place, nostril: { left, ahead, length, breadth, turned, rear, tilt } }: IHumanNose): IHumanSkinSketch {
  const [sin, cos]: [number, number] = [AutoMovieGeometryMath.sin(turned), AutoMovieGeometryMath.cos(turned)];
  const row = ([share, size]: readonly [out: number, size: number]): AutoMovieVector3Tuple[] => {
    const out: number = share * long;
    return Array.from({ length: POINTS }, (_, i) => {
      const turn: number = 2 * Math.PI * i / POINTS;
      const front: number = AutoMovieGeometryMath.cos(turn);
      const [along, across]: [number, number] = [size * length / 2 * front, size * breadth / 2 * AutoMovieGeometryMath.sin(turn) * (1 - DROP * front)];
      const on: number = ahead + along * cos + across * sin;
      return place(left + LEAN * Math.min(0, out) - along * sin + across * cos, on, out + tilt * (on - rear));
    });
  };
  const middle = (share: number): AutoMovieVector3Tuple => place(left + LEAN * Math.min(0, share * long), ahead, share * long + tilt * (ahead - rear));
  return {
    detail: Math.max(DETAIL_BOUNDS[0], Math.min(DETAIL_BOUNDS[1], DETAIL_SHARE * Math.min(length, breadth))), half,
    start: middle(ENDS[0]), end: middle(ENDS[1]), rows: PASSAGE.map(row),
  };
}
