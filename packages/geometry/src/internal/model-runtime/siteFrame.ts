import type {
  IAutoMovieModelDirectionRequest,
  IAutoMovieModelPlace,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISiteSurface } from "../affordance-admission/ISiteSurface";
import { siteSurface } from "../affordance-admission/siteSurface";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose, identity } from "../rigid-transforms/transform";
import { add } from "../vectors/vector3";

/**
 * The frame of a site at a place of its surface. `u` runs over the extent of the surface
 * along its own `X` and `v` along its own `Z`. An absent share stays at the origin of the
 * surface, and without both the place is the origin of the site.
 */
export function siteFrame(
  site: IAutoMovieModelPlace,
  { u, v, offset }: Omit<IAutoMovieModelDirectionRequest.ISite, "site">,
): IAutoMovieTransform {
  if (u === undefined && v === undefined && !offset) return site.frame;
  const place: IAutoMovieVector3 =
    u === undefined && v === undefined
      ? { x: 0, y: 0, z: 0 }
      : placeOn(site, u, v);
  const result = compose(site.frame, {
    ...identity(),
    translation: add(place, {
      x: offset?.x ?? 0,
      y: offset?.y ?? 0,
      z: offset?.z ?? 0,
    }),
  });
  // Composing site frame with local offset can overflow translation to Infinity.
  if (Math.abs(result.translation.x) === Infinity || Math.abs(result.translation.y) === Infinity ||
    Math.abs(result.translation.z) === Infinity)
    throw new RangeError(`Nonfinite site position at ${site.id}`);
  return result;
}

function placeOn(
  site: IAutoMovieModelPlace,
  u: number | undefined,
  v: number | undefined,
): IAutoMovieVector3 {
  const { surface, frame }: ISiteSurface = siteSurface(site);
  const points: readonly { readonly x: number; readonly z: number }[] =
    surface.type === "patch"
      ? surface.outline
      : surface.type === "line"
        ? surface.points
        : [];
  return preparePoint(frame)({ x: share("x", u), y: 0, z: share("z", v) });

  function share(axis: "x" | "z", at: number | undefined): number {
    if (at === undefined) return 0;
    if (at < 0 || at > 1) throw new RangeError("Site share outside [0,1]");
    let low: number = Infinity;
    let high: number = -Infinity;
    for (const point of points) {
      low = Math.min(low, point[axis]);
      high = Math.max(high, point[axis]);
    }
    if (low >= high)
      throw new RangeError(`Missing extent of ${site.id} along the ${axis.toUpperCase()} of its surface`);
    return low + at * (high - low);
  }
}
