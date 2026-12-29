import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { finishLoftSolidReading } from "./finishLoftSolidReading";
import { nearestLoftTriangle } from "./nearestLoftTriangle";

const hitScratch: Float64Array = new Float64Array(3);

/**
 * Signed distance to a part's own solid, in its own coordinates. The vertex
 * normals of the closest triangle lift it to the curved loft.
 *
 * Null means that the point is outside by at least the limit (or strictly
 * deeper inside than the limit when `skipDeepInside` is set). Without a limit
 * every point has a reading.
 */
export function readLoftSolid(
  part: Pick<ILoftComposition.IPart, "solid" | "root" | "middle" | "middleClear" | "leaves" | "reach" | "hint">,
  x: number,
  y: number,
  z: number,
  limit: number = Infinity,
  windingOut?: Float64Array,
  skipDeepInside: boolean = false,
): ILoftSolidReading | null {
  if (part.root === null)
    return { distance: -Infinity, normal: [0, 0, 0], vertices: [0, 0, 0], shares: [1, 0, 0] };
  const nearest: number = nearestLoftTriangle(part, x, y, z, limit, hitScratch);
  return finishLoftSolidReading(
    part,
    x,
    y,
    z,
    nearest,
    hitScratch[0]!,
    hitScratch[1]!,
    hitScratch[2]!,
    undefined,
    windingOut,
    skipDeepInside,
  );
}
