import type { IAutoMovieVector2 } from "@automovie/interface";

import { cutMeet } from "./cutMeet";
import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

/**
 * The control point of a curve with a stated direction at its ends, solved directly. Where
 * only one is stated, the usual point beside the chord is moved onto the line it allows.
 *
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): a curve from its tangents
 */
export function cutTangent(
  a: IAutoMovieVector2,
  b: IAutoMovieVector2,
  start?: number,
  end?: number,
  guess: readonly [number, number] = [0.5, 0],
): IAutoMovieVector2 {
  const x: number = b.x - a.x;
  const y: number = b.y - a.y;
  const g: IAutoMovieVector2 = {
    x: a.x + guess[0] * x - guess[1] * y,
    y: a.y + guess[0] * y + guess[1] * x,
  };
  const s: IAutoMovieVector2 | undefined = start === undefined
    ? undefined
    : unit(start);
  const e: IAutoMovieVector2 | undefined = end === undefined
    ? undefined
    : unit(end);
  const p: IAutoMovieVector2 | undefined = s && e
    ? (cutMeet(a, { x: a.x + s.x, y: a.y + s.y }, b, { x: b.x + e.x, y: b.y + e.y })
      ?? (x * s.y === y * s.x && x * e.y === y * e.x ? project(a, s) : undefined))
    : s ? project(a, s) : e ? project(b, e) : undefined;
  if (!p || (s && (p.x - a.x) * s.x + (p.y - a.y) * s.y <= 0)
    || (e && (b.x - p.x) * e.x + (b.y - p.y) * e.y <= 0))
    throw new RangeError("The quadratic has no control point in the specified directions");
  return p;

  function unit(degrees: number): IAutoMovieVector2 {
    const theta: number = (degrees % 360) * Math.PI / 180;
    return {
      x: degrees % 180 === 90 || degrees % 180 === -90 ? 0 : cosBinary64(theta),
      y: degrees % 180 === 0 ? 0 : sinBinary64(theta),
    };
  }

  function project(
    origin: IAutoMovieVector2,
    axis: IAutoMovieVector2,
  ): IAutoMovieVector2 {
    const t: number = (g.x - origin.x) * axis.x + (g.y - origin.y) * axis.y;
    return { x: origin.x + t * axis.x, y: origin.y + t * axis.y };
  }
}
