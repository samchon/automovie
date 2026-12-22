import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/**
 * How far a carrier is drawn back, and then turned, for a drawn hand to be
 * within an arm's reach, each by the least that does it.
 *
 * Drawn back by `b` along the unit line `d`, a wrist that is `r` from the shoulder
 * comes to `|r - b d|`, which first equals the reach `R` at
 * `b = r.d - sqrt((r.d)^2 - |r|^2 + R^2)`. Where the line passes the shoulder
 * farther off than that, the carrier goes back to the nearest point of the line,
 * and turns in the plane of its hanging point, the wrist and the shoulder until
 * the law of cosines gives the reach.
 *
 * @param props.wrist The drawn wrist, in metres in the carrier's frame, as the other points are.
 * @param props.line The unit vector that the blade leaves along.
 * @param props.length How long the draw is. A carrier goes back no farther.
 * @returns The metres back, and the degrees about an axis through the hanging point.
 */
export function leastPull({ wrist, shoulder, hang, line, length, reach }: {
  readonly wrist: Vector;
  readonly shoulder: Vector;
  readonly hang: Vector;
  readonly line: Vector;
  readonly length: number;
  readonly reach: number;
}): { readonly back: number; readonly angle: number; readonly axis: Vector } {
  const r: Vector = V.subtract(wrist, shoulder);
  const along: number = V.dot(r, line);
  const beyond: number = V.dot(r, r) - reach * reach;
  const back: number = beyond <= 0 ? 0
    : Math.min(length, Math.max(0, along - Math.sqrt(Math.max(0, along * along - beyond))));
  const still = { back, angle: 0, axis: line };
  const a: Vector = V.subtract(V.addScaled(wrist, line, -back), hang);
  const b: Vector = V.subtract(shoulder, hang);
  const normal: Vector = V.cross(a, b);
  const area: number = V.length(normal);
  const product: number = V.length(a) * V.length(b);
  const cosine: number = (V.dot(a, a) + V.dot(b, b) - reach * reach) / (2 * product);
  // A wrist in line with the hanging point and the shoulder is turned by nothing towards it.
  if (area === 0) return still;
  const angle: number = Math.atan2(area, V.dot(a, b)) - Math.acos(Math.min(1, Math.max(-1, cosine)));
  return angle > 0 ? { back, angle: angle * 180 / Math.PI, axis: V.scale(normal, 1 / area) } : still;
}
