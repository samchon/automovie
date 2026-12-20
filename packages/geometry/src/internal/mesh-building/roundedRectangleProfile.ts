import { AutoMovieGeometryMeshWeldGrid } from "../../constants/AutoMovieGeometryMeshWeldGrid";
import { type AutoMovieGeometryMeshBuildingOperations } from "../../operations/AutoMovieGeometryMeshBuildingOperations";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { positive } from "../geometry-admission/positive";

/**
 * Sample one quarter circle and reflect it across both axes.
 *
 * The inset and radial offset follow three.js 7817146e9's RoundedBoxGeometry
 * construction in two dimensions. Equal angle samples follow EllipseCurve.
 * Exact axis endpoints keep the specified spans at every resolution.
 */
export function roundedRectangleProfile(
  props: AutoMovieGeometryMeshBuildingOperations.IRoundedRectangleProfile,
): IAutoMovieProfilePoint[] {
  const halfX: number = props.width / 2;
  const halfY: number = props.height / 2;
  const radius: number = props.radius;
  const segments: number = props.segments;
  positive(halfX, "profile half-width");
  positive(halfY, "profile half-height");
  if (!(radius >= 0 && radius <= Math.min(halfX, halfY)))
    throw new Error("corner radius must fit both half-spans");
  // Match the construction display grid's 16,384-interval full turn.
  if (!Number.isInteger(segments) || segments < 1 || segments > 4096)
    throw new Error("corner segments must be an integer in [1, 4096]");

  const x: number = halfX - radius;
  const y: number = halfY - radius;
  const ring: IAutoMovieProfilePoint[] = [{ x: halfX, y }];
  if (radius > 0) {
    for (let i: number = 1; i < segments; ++i) {
      const angle: number = (i / segments) * (Math.PI / 2);
      ring.push({
        x: x + radius * Math.cos(angle),
        y: y + radius * Math.sin(angle),
      });
    }
    ring.push({ x, y: halfY });
  }

  // A collapsed side puts its tangency on the mirror axis. Emit it once.
  for (let i: number = ring.length - (x === 0 ? 2 : 1); i >= 0; --i) {
    const point: IAutoMovieProfilePoint = ring[i]!;
    ring.push({ x: -point.x, y: point.y });
  }
  const skip: number = y === 0 ? 1 : 0;
  for (let i: number = ring.length - 1 - skip; i >= skip; --i) {
    const point: IAutoMovieProfilePoint = ring[i]!;
    ring.push({ x: point.x, y: -point.y });
  }

  // At extreme scales an arc sample can round onto its neighbour or chord.
  // Check the ordered ring in linear time before a consumer builds a hull.
  // A turn can survive in binary64 while its endpoints share a weld cell.
  // Use the XY part of weldMeshCorners at either cap, including the seam.
  const cells: Set<string> = new Set();
  let a: IAutoMovieProfilePoint = ring[ring.length - 2]!;
  let b: IAutoMovieProfilePoint = ring[ring.length - 1]!;
  for (const c of ring) {
    const turn: number =
      (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    if (!(turn > 0))
      throw new Error("rounded profile loses strict convexity at this scale");
    const u: number = Math.round(c.x * AutoMovieGeometryMeshWeldGrid);
    const v: number = Math.round(c.y * AutoMovieGeometryMeshWeldGrid);
    if (overflowsBinary64(u) || overflowsBinary64(v))
      throw new Error("rounded profile exceeds the mesh weld grid");
    const cell: string = `${u},${v}`;
    if (cells.has(cell))
      throw new Error("rounded profile points coincide on the mesh weld grid");
    cells.add(cell);
    a = b;
    b = c;
  }
  return ring;
}
