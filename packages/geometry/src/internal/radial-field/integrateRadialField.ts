import type { IAutoMovieIntegrateRadialField } from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { measureTuplePlanarArea } from "../planar-area/measureTuplePlanarArea";
import type { IRadialIntegral } from "./IRadialIntegral";
import type { Point } from "./Point";
import { clip } from "./clip";
import { integrate } from "./integrate";

/**
 * Integrate the strongest compact radial site field over a convex polygon.
 *
 * The caller supplies a dense finite polygon and finite sphere centres in one common length unit and an orthonormal plane frame. Site Z is
 * signed distance from the plane. The common radius is positive with
 * representable nonzero square. The field is the strongest positive (1 -
 * distance² / radius²) raised to a positive whole power.
 *
 * Returns the unsigned footprint area, integrated scalar in squared units and
 * integrated planar gradient in length units. A degenerate footprint or an
 * empty field returns zero scalar and gradient. The caller owns convexity and
 * site selection. Estimates use binary64 arithmetic.
 *
 * @throws Error for invalid input or unrepresentable geometry arithmetic.
 */
export function integrateRadialField(
  props: IAutoMovieIntegrateRadialField.IProps,
): IAutoMovieIntegrateRadialField.IOutput {
  if (props.radius <= 0)
    throw new Error("Radial footprint needs a positive radius");
  if (!Number.isInteger(props.power) || props.power < 1)
    throw new Error("Radial footprint needs a positive whole power");
  const radiusSquared: number = props.radius * props.radius;
  // Detects underflow or overflow of this code's own squared radius, not an
  // invalid input.
  if (radiusSquared === 0 || radiusSquared === Infinity)
    throw new Error(
      "Radial support radius exceeds the squared-coordinate range",
    );
  const polygon: Point[] = props.polygon.map(
    (point: readonly [number, number]): Point => [point[0], point[1]],
  );
  const sites: IAutoMovieIntegrateRadialField.ISite[] = [];
  for (const site of props.sites) {
    // A sphere that does not reach the plane contributes no positive field
    // and cannot take a point from the support of a sphere that does.
    if (Math.abs(site.z) < props.radius) sites.push(site);
  }
  const signed: number = measureTuplePlanarArea(polygon);
  // Detects overflow of this code's own area sum, not an invalid input.
  if (signed === Infinity)
    throw new Error("Radial footprint area exceeds finite arithmetic");
  if (signed < 0) polygon.reverse();
  const extent: number = Math.abs(signed);
  if (extent === 0 || sites.length === 0)
    return { integral: 0, gradient: [0, 0], area: extent };
  const squares = sites.map(({ x, y, z }) => {
    const sx: number = x * x;
    const sy: number = y * y;
    const sz: number = z * z;
    return {
      x: sx,
      y: sy,
      z: sz,
      overflows: [sx, sy, sz].some(overflowsBinary64),
    };
  });
  let integral: number = 0;
  const gradient: Point = [0, 0];
  for (let i: number = 0; i < sites.length; ++i) {
    const site: IAutoMovieIntegrateRadialField.ISite = sites[i]!;
    const own = squares[i]!;
    let cell: Point[] = polygon;
    for (let j: number = 0; j < sites.length && cell.length >= 3; ++j) {
      if (i === j) continue;
      const other: IAutoMovieIntegrateRadialField.ISite = sites[j]!;
      const normal: Point = [2 * (other.x - site.x), 2 * (other.y - site.y)];
      const opposite = squares[j]!;
      const constant: number =
        opposite.x + opposite.y + opposite.z - own.x - own.y - own.z;
      // Detects overflow of this code's own bisector, not an invalid input,
      // with each square tested before the differences can meet it.
      if (
        overflowsBinary64(normal[0]) ||
        overflowsBinary64(normal[1]) ||
        opposite.overflows ||
        own.overflows ||
        overflowsBinary64(constant)
      )
        throw new Error("Radial site partition exceeds finite arithmetic");
      if (normal[0] === 0 && normal[1] === 0 && constant === 0) {
        if (j < i) cell = [];
        continue;
      }
      cell = clip(cell, normal, constant);
    }
    const result: IRadialIntegral = integrate(
      cell,
      site,
      radiusSquared,
      props.power,
    );
    integral += result.integral;
    gradient[0] += result.gradient[0];
    gradient[1] += result.gradient[1];
  }
  // Detects overflow of this code's own integration, not an invalid input.
  if (
    overflowsBinary64(integral) ||
    gradient.some(overflowsBinary64)
  )
    throw new Error(
      "Radial footprint integration exceeded finite arithmetic",
    );
  return {
    integral: Math.max(0, Math.min(extent, integral)),
    gradient,
    area: extent,
  };
}
