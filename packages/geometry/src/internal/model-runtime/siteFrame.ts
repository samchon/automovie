import type {
  IAutoMovieAffordance,
  IAutoMovieModelDirectionRequest,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose, identity } from "../rigid-transforms/transform";

export function siteFrame(
  site: IAutoMovieAffordance,
  { u, v, offset }: Omit<IAutoMovieModelDirectionRequest.ISite, "site">,
): IAutoMovieTransform {
  if (u === undefined && v === undefined && !offset) return site.frame;
  const local: IAutoMovieTransform = identity();
  const p = local.translation;
  if (site.kind === undefined && (u !== undefined || v !== undefined)) {
    if ((u ?? 0) < 0 || (u ?? 0) > 1 || (v ?? 0) < 0 || (v ?? 0) > 1)
      throw new RangeError("Site share outside [0,1]");
    const at: IAutoMovieVector3 = surfacePlace(site, u, v);
    p.x = at.x;
    p.y = at.y;
    p.z = at.z;
  } else if (u !== undefined) {
    if (u < 0 || u > 1) throw new RangeError("First site share outside [0,1]");
    const length = ["bar", "handle", "ledge", "rein"].includes(site.kind)
      ? site.length
      : ["seat", "surface", "pedal", "stirrup", "aperture", "cavity"].includes(
        site.kind,
      )
        ? site.width
        : undefined;
    if (length === undefined || length <= 0)
      throw new RangeError(`Missing first extent at ${site.id}`);
    p.x = (u - 0.5) * length;
  }
  if (site.kind !== undefined && v !== undefined) {
    if (v < 0 || v > 1) throw new RangeError("Second site share outside [0,1]");
    if (site.kind === "aperture" && site.height && site.height > 0)
      p.y = v * site.height;
    else if (site.kind === "seat" && site.depth && site.depth > 0)
      p.z = -v * site.depth;
    else if (
      ["surface", "pedal", "stirrup", "cavity"].includes(site.kind) &&
      site.depth &&
      site.depth > 0
    )
      p.z = (v - 0.5) * site.depth;
    else throw new RangeError(`Missing second extent at ${site.id}`);
  }
  p.x += offset?.x ?? 0;
  p.y += offset?.y ?? 0;
  p.z += offset?.z ?? 0;
  const result = compose(site.frame, local);
  // Composing site frame with local offset can overflow translation to Infinity.
  if (Math.abs(result.translation.x) === Infinity || Math.abs(result.translation.y) === Infinity ||
    Math.abs(result.translation.z) === Infinity)
    throw new RangeError(`Nonfinite site position at ${site.id}`);
  return result;
}

/**
 * A place of a stated surface, in the frame of its site: `u` runs over its extent
 * along its `X` and `v` along its `Z`. An absent share stays at the origin of the
 * surface.
 */
function surfacePlace(
  { id, surface, surfaceFrame }: IAutoMovieAffordance,
  u: number | undefined,
  v: number | undefined,
): IAutoMovieVector3 {
  const points: readonly { readonly x: number; readonly z: number }[] =
    surface === undefined || surface.type === "point"
      ? []
      : surface.type === "line"
        ? surface.points
        : surface.outline;
  const share = (axis: "x" | "z", at: number | undefined): number => {
    if (at === undefined) return 0;
    if (points.length === 0) throw new RangeError(`Missing surface at ${id}`);
    let low: number = Infinity;
    let high: number = -Infinity;
    for (const point of points) {
      low = Math.min(low, point[axis]);
      high = Math.max(high, point[axis]);
    }
    return low + at * (high - low);
  };
  const place: IAutoMovieVector3 = { x: share("x", u), y: 0, z: share("z", v) };
  return surfaceFrame === undefined ? place : preparePoint(surfaceFrame)(place);
}
