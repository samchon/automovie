import type {
  IAutoMovieConvexSpaceCell,
  IAutoMovieHalfSpacePlane,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { planarCross } from "../planar-intersection/planarCross";
import { triangulatePlanarParts } from "../planar-region/triangulatePlanarParts";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { dot } from "../vectors/vector3/dot";

/**
 * Preserve a convex room as one cell so its internal diagonals never become inspection walls.
 *
 * @param rings The level outline of the room, in the space of its building.
 * @param frame Where the building stands.
 * @param tell Hears of an outline that crosses itself, whose parts are then cells of their own.
 */
export function roomCells(
  id: string, rings: IAutoMovieVector3[][], height: number, frame: IAutoMovieRigidTransform,
  tell: (reason: string) => void,
): IAutoMovieConvexSpaceCell[] {
  const plan = (ring: IAutoMovieVector3[]): IAutoMovieVector2[] => ring.map(
    ({ x, z }) => ({ x, y: z }),
  );
  const region = triangulatePlanarParts(
    plan(rings[0]!),
    rings.slice(1).map(plan),
    id,
  );
  if (!region.success) {
    const { reason } = region.errors[0]!;
    if (!region.value.length) throw new RangeError(reason);
    tell(reason);
  }
  const floor: number = rings[0]![0]!.y;
  const cells: IAutoMovieConvexSpaceCell[] = [];
  for (const { points, rings: own, triangles } of region.value) {
    if (own.length === 1 && points.every((p, i) =>
      planarCross(p, points[(i + 1) % points.length]!, points[(i + 2) % points.length]!) >= 0)) {
      cells.push(cell(points, cells.length));
      continue;
    }
    for (let i: number = 0; i < triangles.length; i += 3)
      cells.push(cell([points[triangles[i]!]!, points[triangles[i + 1]!]!, points[triangles[i + 2]!]!], cells.length));
  }
  return cells;

  function cell(
    loop: readonly IAutoMovieVector2[],
    index: number,
  ): IAutoMovieConvexSpaceCell {
    const planes: IAutoMovieHalfSpacePlane[] = [
      { normal: { x: 0, y: -1, z: 0 }, offset: -floor },
      { normal: { x: 0, y: 1, z: 0 }, offset: floor + height },
    ];
    for (const [i, p] of loop.entries()) {
      const q = loop[(i + 1) % loop.length]!;
      const norm: number = hypotBinary64(q.x - p.x, q.y - p.y);
      const x: number = (q.y - p.y) / norm;
      const z: number = (p.x - q.x) / norm;
      planes.push({ normal: { x, y: 0, z }, offset: x * p.x + z * p.y });
    }
    return {
      id: id + "/" + index,
      planes: planes.map((plane) => {
        const normal: IAutoMovieVector3 = rotateVector(
          frame.rotation,
          plane.normal,
        );
        return { normal, offset: plane.offset + dot(normal, frame.position) };
      }),
    };
  }
}
