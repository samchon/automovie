import type { IAutoMovieEnvironment } from "@automovie/interface";

import { writeRotationMatrix } from "../rotation/writeRotationMatrix";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";

/** Report dimensions lost to translation while preserving the drawable placement. */
export function checkPlacementSpans(
  placements: readonly Pick<IAutoMovieEnvironment.IPlacement, "bounds" | "id" | "entryId" | "frame">[],
  extents: IEnvironmentState["extents"],
  report: (fault: EnvironmentFault) => void,
  prefix: readonly string[] = [],
  start: number = 0,
  end: number = placements.length,
): void {
  if (!extents?.size) return;
  const axes = ["x", "y", "z"] as const;
  let matrix: Float64Array | undefined;
  for (let index = start; index < end; ++index) {
    const { bounds, id, entryId, frame } = placements[index]!;
    if (!bounds) continue;
    const { min, max } = bounds;
    if (min.x !== max.x && min.y !== max.y && min.z !== max.z) continue;
    const extent = extents.get(id);
    if (!extent) continue;
    const { x, y, z, w } = frame.rotation;
    matrix ??= new Float64Array(9);
    writeRotationMatrix(matrix, x, y, z, w);
    for (const [row, axis] of axes.entries()) {
      if (min[axis] !== max[axis]) continue;
      // A genuinely planar model may have zero extent on this world axis.
      for (const [column, local] of axes.entries()) {
        if (extent.min[local] === extent.max[local] || matrix[3 * row + column] === 0) continue;
        report(new EnvironmentFault(
          [...prefix, "entries", entryId, "content"],
          `Placement ${id} loses its ${axis} span at this world position.`,
          undefined, "Move the environment origin closer to the placement.", 0,
        ));
        break;
      }
    }
  }
}
