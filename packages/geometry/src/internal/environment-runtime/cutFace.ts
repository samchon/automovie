import type { IAutoMovieVector2 } from "@automovie/interface";

import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { faceRectangle } from "./faceRectangle";

/**
 * The parts of a ring that lie within a wall's face, each against the clock.
 *
 * Either ring may cross itself. Who reads its statement tells that.
 */
export function cutFace(
  face: readonly IAutoMovieVector2[],
  ring: readonly IAutoMovieVector2[],
): IAutoMovieVector2[][] {
  const [a, b] = [faceRectangle(face), faceRectangle(ring)];
  const left: number = Math.max(a.left, b.left);
  const right: number = Math.min(a.right, b.right);
  const bottom: number = Math.max(a.bottom, b.bottom);
  const top: number = Math.min(a.top, b.top);
  if (left >= right || bottom >= top) return [];
  if (a.exact && b.exact)
    return [
      [
        { x: left, y: bottom },
        { x: right, y: bottom },
        { x: right, y: top },
        { x: left, y: top },
      ],
    ];
  const cut = combinePlanarRegions(
    [{ outer: [...face] }],
    [{ outer: [...ring] }],
    "intersection",
  );
  if (!cut.success && cut.value === null)
    throw new RangeError(cut.errors[0]!.reason);
  return (cut.value ?? []).map(({ outer }) => [...outer]);
}
