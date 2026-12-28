import { enterLoftFrame } from "../loft-solid/enterLoftFrame";
import { nearestLoftTriangle } from "../loft-solid/nearestLoftTriangle";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftStand } from "./ILoftStand";
import { walkOnStand } from "./walkOnStand";

/** Prepare the search for the closest place of a part from anywhere. It gives null beyond the limit. */
export function prepareStandSearch(
  stand: ILoftStand,
): (
  x: number,
  y: number,
  z: number,
  limit?: number,
) => ILoftPlace | null {
  const { part } = stand;
  let cells: Int32Array | undefined = stand.faceCells;
  if (!cells) {
    const { faces } = stand.chart;
    cells = new Int32Array(part.solid.triangles.length / 3);
    for (let at: number = 0; at < faces.length; ++at) {
      const face: number = faces[at]!;
      if (face >= 0) cells[face] = at >> 1;
    }
  }
  const hit: Float64Array = new Float64Array(3);
  return (x, y, z, limit = Infinity) => {
    const nearest: number = nearestLoftTriangle(
      part,
      ...enterLoftFrame(part.frame, x, y, z),
      limit,
      hit,
    );
    return nearest < 0 ? null : walkOnStand(stand, cells[nearest]!, x, y, z);
  };
}
