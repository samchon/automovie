import type {
  IAutoMovieModelPlace,
  IAutoMovieRigSurfacePatch,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { prepareConvexHull2D } from "../convex-hull/hullQueries/prepareConvexHull2D";
import type { ISiteSurface } from "./ISiteSurface";

/**
 * The surface at which a site touches and where it lies in the frame of the site.
 *
 * It is the stated one. Without one it follows from the sizes the site states: a support
 * outline, whose points have no order, a drawn outline, a width and a depth about the
 * origin, an opening of a width and a height that stands on it, a span along `+X`, or a
 * disc across `+Y`. A site without a size touches at a point.
 */
export function siteSurface(site: IAutoMovieModelPlace): ISiteSurface {
  const { surface, extent, outline, width, depth, height, length, radius, aperture } = site;
  if (surface !== undefined) {
    const { frame, ...form } = surface;
    return { surface: form, frame: frame ?? AT_SITE };
  }
  if (extent) return patch(prepareConvexHull2D()(extent));
  if (outline) return patch(outline);
  if (width !== undefined && depth !== undefined) return patch(rectangle(width, depth));
  if (width !== undefined && height !== undefined)
    return patch(rectangle(width, height), {
      position: { x: 0, y: height / 2, z: 0 },
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    });
  if (height !== undefined && length === undefined)
    return {
      frame: {
        position: { x: 0, y: height / 2, z: 0 },
        rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
      surface: {
        type: "line",
        points: [{ x: 0, y: 0, z: -height / 2 }, { x: 0, y: 0, z: height / 2 }],
        closed: false,
        radius: radius ?? (aperture ?? 0) / 2,
      },
    };
  const span: number | undefined = width ?? length;
  if (span !== undefined)
    return {
      frame: AT_SITE,
      surface: {
        type: "line",
        points: [{ x: -span / 2, y: 0, z: 0 }, { x: span / 2, y: 0, z: 0 }],
        closed: false,
        radius: radius ?? (aperture ?? 0) / 2,
      },
    };
  if (radius !== undefined)
    return patch(Array.from({ length: CORNERS }, (_, k) => ({
      x: radius * cosBinary64((2 * Math.PI * k) / CORNERS),
      z: radius * sinBinary64((2 * Math.PI * k) / CORNERS),
    })));
  return { surface: { type: "point" }, frame: AT_SITE };
}

function patch(
  outline: readonly IAutoMovieRigSurfacePatch.ICorner[],
  frame: IAutoMovieRigidTransform = AT_SITE,
): ISiteSurface {
  return { frame, surface: { type: "patch", outline: outline.map(({ x, z }) => ({ x, z })) } };
}

function rectangle(width: number, depth: number): IAutoMovieRigSurfacePatch.ICorner[] {
  return [
    { x: -width / 2, z: -depth / 2 },
    { x: width / 2, z: -depth / 2 },
    { x: width / 2, z: depth / 2 },
    { x: -width / 2, z: depth / 2 },
  ];
}

const AT_SITE: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** Corners of the polygon that stands for a disc, which misses the circle by 0.9 % of the radius. */
const CORNERS: number = 24;
