import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { hypotBinary64 } from "../binary64/binary64Operations";
import { prepareConvexHull2D } from "../convex-hull/hullQueries/prepareConvexHull2D";
import type { ICordSection } from "./ICordSection";

const convexHull2D = prepareConvexHull2D();

/**
 * Compute the equivalent round radius and principal bending-axis anisotropy of a bar cross
 * section from an end face projected orthogonally onto the plane perpendicular to `way`.
 *
 * Uses Green's theorem polygon moments to compute the 2x2 second-moment-of-area tensor
 * relative to the section centroid, then compares the principal moments. Sections whose
 * relative moment spread is at most `EVEN` (0.15, accommodating straight sectors of 6+ sided
 * rings) are treated as round (`flat: null`).
 *
 * @param face Corners of an end face in 3D space.
 * @param way Unit direction along the bar axis.
 * @returns `null` when the projected section has zero area or degenerate principal moment.
 */
export function cordSection(
  face: readonly IAutoMovieVector3[],
  way: IAutoMovieVector3,
): ICordSection | null {
  if (face.length < 3) return null;
  const slightest: number = Math.min(
    Math.abs(way.x),
    Math.abs(way.y),
    Math.abs(way.z),
  );
  const side: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
    AutoMovieGeometryVector3.cross(
      way,
      Math.abs(way.x) === slightest
        ? { x: 1, y: 0, z: 0 }
        : Math.abs(way.y) === slightest
          ? { x: 0, y: 1, z: 0 }
          : { x: 0, y: 0, z: 1 },
    ),
  );
  const other: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(way, side);
  const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.mean(face);
  const outline: readonly IAutoMovieVector3[] = convexHull2D(
    face.map((corner: IAutoMovieVector3): IAutoMovieVector3 => {
      const ox: number = corner.x - middle.x;
      const oy: number = corner.y - middle.y;
      const oz: number = corner.z - middle.z;
      return {
        x: side.x * ox + side.y * oy + side.z * oz,
        y: 0,
        z: other.x * ox + other.y * oy + other.z * oz,
      };
    }),
  );
  let twice: number = 0;
  let x: number = 0;
  let z: number = 0;
  let xx: number = 0;
  let zz: number = 0;
  let xz: number = 0;
  for (const [index, a] of outline.entries()) {
    const b: IAutoMovieVector3 = outline[(index + 1) % outline.length]!;
    const cross: number = a.x * b.z - a.z * b.x;
    twice += cross;
    x += (cross * (a.x + b.x)) / 6;
    z += (cross * (a.z + b.z)) / 6;
    xx += (cross * (a.x * a.x + a.x * b.x + b.x * b.x)) / 12;
    zz += (cross * (a.z * a.z + a.z * b.z + b.z * b.z)) / 12;
    xz +=
      (cross * (a.x * b.z + 2 * a.x * a.z + 2 * b.x * b.z + b.x * a.z)) / 24;
  }
  const area: number = twice / 2;
  if (outline.length < 3 || area === 0) return null;
  const cx: number = x / area;
  const cz: number = z / area;
  const wide: number = xx / area - cx * cx;
  const high: number = zz / area - cz * cz;
  const lean: number = xz / area - (x * z) / (area * area);
  const mean: number = (wide + high) / 2;
  const spread: number = hypotBinary64((wide - high) / 2, lean);
  const least: number = mean - spread;
  if (least <= 0) return null;
  if (spread <= EVEN * mean) {
    let radius: number = 0;
    for (let i: number = 0; i < outline.length; ++i) {
      const c: IAutoMovieVector3 = outline[i]!;
      const r: number = hypotBinary64(c.x, c.z);
      if (r > radius) radius = r;
    }
    return { radius, flat: null };
  }
  const tx: number = wide >= high ? lean : least - high;
  const tz: number = wide >= high ? least - wide : lean;
  const size: number = hypotBinary64(tx, tz);
  let minH: number = Infinity;
  let maxH: number = -Infinity;
  for (let i: number = 0; i < outline.length; ++i) {
    const c: IAutoMovieVector3 = outline[i]!;
    const h: number = (tx * c.x + tz * c.z) / size;
    if (h < minH) minH = h;
    if (h > maxH) maxH = h;
  }
  return {
    radius: Math.sqrt(Math.abs(area) / Math.PI),
    flat: {
      out: AutoMovieGeometryVector3.normalize({
        x: side.x * tx + other.x * tz,
        y: side.y * tx + other.y * tz,
        z: side.z * tx + other.z * tz,
      }),
      thickness: maxH - minH,
      stiffer: (mean + spread) / least,
    },
  };
}

/**
 * Relative moment spread below which a polygonal cross section is treated as round. A
 * straight chord sector of a 6+ sided ring can be flatter than the circular ring by up to
 * this share.
 */
const EVEN: number = 0.15;
