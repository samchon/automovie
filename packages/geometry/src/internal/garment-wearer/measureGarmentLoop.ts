import type { IAutoMovieGarmentSection, IAutoMovieGeometryError, IAutoMovieResult, IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryPlanarGeometry } from "../../architecture/AutoMovieGeometryPlanarGeometry";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { refuseGarmentWearer } from "./refuseGarmentWearer";

interface ISection extends IAutoMovieGarmentSection {
  readonly points: readonly IAutoMovieVector2[];
  readonly edges: readonly [number, number][];
  readonly left: IAutoMovieVector3;
  readonly front: IAutoMovieVector3;
  readonly up: IAutoMovieVector3;
  readonly winding: "cw" | "ccw";
}

type Section = IAutoMovieResult<ISection, IAutoMovieGeometryError, null>;

/** Measure the four quadrant arcs of a projected section. */
export function measureGarmentLoop(
  center: IAutoMovieVector3, loop: readonly IAutoMovieVector2[], edges: readonly [number, number][],
  left: IAutoMovieVector3, front: IAutoMovieVector3, up: IAutoMovieVector3,
  spatial?: readonly IAutoMovieVector3[],
): Section {
  const origin = { x: 0, y: 0 };
  let area: number = 0;
  const arcs: number[] = [0,0,0,0];
  const rounding: number = AutoMovieGeometryPlanarGeometry.planarRounding(loop);
  for (const [i,p] of loop.entries()) {
    const q: IAutoMovieVector2 = loop[(i + 1) % loop.length]!;
    if (AutoMovieGeometryPlanarGeometry.pointOnSegment(origin, p, q, rounding))
      return refuseGarmentWearer("center", center, "Centre lies on the cut.");
    area += p.x * q.y - p.y * q.x;
    const dx: number = q.x - p.x;
    const dz: number = q.y - p.y;
    const length: number = spatial
      ? AutoMovieGeometryVector3.distance(spatial[i]!, spatial[(i + 1) % loop.length]!)
      : AutoMovieGeometryMath.hypot(dx, dz);
    const marks: number[] = [0,1];
    for (const u of [-p.x / dx,-p.y / dz]) if (u > 0 && u < 1) marks.push(u);
    marks.sort((a: number, b: number): number => a - b);
    for (let j: number = 1; j < marks.length; ++j) {
      const u: number = (marks[j - 1]! + marks[j]!) / 2;
      const quadrant: number = (p.x + u * dx < 0 ? 1 : 0) +
        (p.y + u * dz < 0 ? 2 : 0);
      arcs[quadrant] += length * (marks[j]! - marks[j - 1]!);
    }
  }
  // Detects missing quadrant arc or arithmetic overflow.
  if (arcs.some((n: number): boolean => n <= 0 || n === Infinity))
    return refuseGarmentWearer("section", center, "Incomplete quadrant measurements.");
  // Detects degenerate or overflowing signed section area.
  if (area === 0 || Math.abs(area) === Infinity)
    return refuseGarmentWearer("section", center, "Undefined winding of the skin section.");
  return {
    success: true,
    value: {
      center: { ...center },
      points: loop,
      edges,
      left: { ...left },
      front: { ...front },
      up: { ...up },
      winding: area > 0 ? "ccw" : "cw",
      frontLeft: arcs[0]!,
      frontRight: arcs[1]!,
      backLeft: arcs[2]!,
      backRight: arcs[3]!,
    },
  };
}
