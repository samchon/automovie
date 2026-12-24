import type {
  IAutoMovieAffordance,
  IAutoMovieModelDirectionRequest,
  IAutoMovieTransform,
} from "@automovie/interface";

import { compose, identity } from "../rigid-transforms/transform";

export function siteFrame(
  site: IAutoMovieAffordance,
  { u, v, offset }: Omit<IAutoMovieModelDirectionRequest.ISite, "site">,
): IAutoMovieTransform {
  if (u === undefined && v === undefined && !offset) return site.frame;
  const local: IAutoMovieTransform = identity();
  const p = local.translation;
  if (u !== undefined) {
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
  if (v !== undefined) {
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
