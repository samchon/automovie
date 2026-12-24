
import type { ISolidMeshIncidenceHalfedge } from "./ISolidMeshIncidenceHalfedge";
import type { IAutoMovieSolidMeshIncidence } from "../../geometry/solid/IAutoMovieSolidMeshIncidence";

/**
 * List the boundary walk that starts at one incidence.
 *
 * Marks each incidence it passes in `seen`. Null when the successors reach an
 * incidence seen before without returning to `first`.
 */
export function solidMeshIncidenceTrace(
  halves: readonly ISolidMeshIncidenceHalfedge[],
  next: readonly number[],
  first: number,
  seen: Uint8Array,
): IAutoMovieSolidMeshIncidence.IWalk | null {
  const ids: number[] = [];
  const lifts: number[] = [];
  let winding: number = 0;
  let edge: number = first;
  while (seen[edge] === 0) {
    const at: ISolidMeshIncidenceHalfedge = halves[edge]!;
    seen[edge] = 1;
    ids.push(at.from);
    lifts.push(winding);
    winding += at.turn;
    edge = next[edge]!;
  }
  return edge === first ? { vertices: ids, lifts, winding } : null;
}
