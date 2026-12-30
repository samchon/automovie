import type {
  IAutoMovieModelPlace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareConvexHull2D } from "../convex-hull/hullQueries/prepareConvexHull2D";
import { of } from "../rigid-transforms/transform/of";
import { prepareSlerp } from "../rotation/quaternion";

type Site = IAutoMovieModelPlace;
type Surface = NonNullable<Site["surface"]>;
type Measure = "aperture" | "depth" | "length" | "width" | "height" | "radius";

/** Follow both a contact and its local footprint through one leg of a morph. */
export function prepareMorphSite(
  from: Site,
  to: Site,
  measures: readonly Measure[],
): (share: number) => Site {
  if (from.kind !== to.kind || from.rides !== to.rides)
    throw new RangeError(`Site ${from.id} changes joint or carrier`);
  const turn = prepareSlerp(from.frame.rotation, to.frame.rotation);
  const outline = from.outline;
  if (outline?.length !== to.outline?.length)
    throw new RangeError(`Site ${from.id} changes its outline topology`);
  // Extent points have no authored order. Pair their convex hulls in the
  // common XZ winding, independently of input order and interior witnesses.
  const hull = from.extent || to.extent ? prepareConvexHull2D() : undefined;
  const first = from.extent ? hull!(from.extent) : null;
  const last = to.extent ? hull!(to.extent) : null;
  if (first?.length !== last?.length)
    throw new RangeError(`Site ${from.id} changes its support topology`);
  const surface = prepareSurface(from.id, from.surface, to.surface);
  return (share) => {
    if (share === 0 || share === 1) {
      const endpoint = share === 0 ? from : to;
      const { translation, rotation, scale } = endpoint.frame;
      return { ...endpoint, frame: of({ ...translation }, { ...rotation }, { ...scale }) };
    }
    const result: Site = {
      ...from,
      frame: of(
        point(from.frame.translation, to.frame.translation, share),
        turn(share),
        point(from.frame.scale, to.frame.scale, share),
      ),
      extent: first && last ? first.map((p, i) => point(p, last[i]!, share)) : null,
    };
    if (outline) result.outline = outline.map((p, i) => point(p, to.outline![i]!, share));
    if (surface) result.surface = surface(share);
    for (const key of measures) {
      const a = from[key], b = to[key];
      if (a !== undefined && b !== undefined) result[key] = mix(a, b, share);
    }
    return result;
  };
}

function prepareSurface(
  id: string,
  a: Surface | undefined,
  b: Surface | undefined,
): ((share: number) => Surface) | undefined {
  if (!a && !b) return undefined;
  const mismatch = (): never => {
    throw new RangeError(`Site ${id} changes its contact surface topology`);
  };
  if (!a || !b) return mismatch();
  const origin = { x: 0, y: 0, z: 0 };
  const unit = { ...origin, w: 1 };
  const turn = prepareSlerp(a.frame?.rotation ?? unit, b.frame?.rotation ?? unit);
  const at = (share: number) => a.frame || b.frame
    ? { frame: {
      position: point(a.frame?.position ?? origin, b.frame?.position ?? origin, share),
      rotation: turn(share),
    } }
    : {};
  if (a.type === "point" && b.type === "point")
    return (share) => ({ type: "point", ...at(share) });
  if (a.type === "line" && b.type === "line") {
    if (a.closed !== b.closed || a.points.length !== b.points.length) return mismatch();
    return (share) => ({
      type: "line",
      ...at(share),
      closed: a.closed,
      points: a.points.map((p, i) => point(p, b.points[i]!, share)),
      radius: mix(a.radius, b.radius, share),
    });
  }
  if (a.type === "patch" && b.type === "patch") {
    if (a.outline.length !== b.outline.length) return mismatch();
    return (share) => ({
      type: "patch",
      ...at(share),
      outline: a.outline.map((p, i) => ({
        x: mix(p.x, b.outline[i]!.x, share),
        z: mix(p.z, b.outline[i]!.z, share),
      })),
    });
  }
  return mismatch();
}

function mix(a: number, b: number, share: number): number {
  return a * (1 - share) + b * share;
}

function point(a: IAutoMovieVector3, b: IAutoMovieVector3, share: number): IAutoMovieVector3 {
  return { x: mix(a.x, b.x, share), y: mix(a.y, b.y, share), z: mix(a.z, b.z, share) };
}
