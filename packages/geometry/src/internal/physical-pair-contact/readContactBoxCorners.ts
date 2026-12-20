import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  AutoMovieGeometryPhysicsPairDistanceTypes,
} from "../../physics/collision/AutoMovieGeometryPhysicsPairDistanceTypes";
import { physicalBoxEdges } from "../physical-shape/pair/physicalBoxEdges";

/* Bind the private wire endpoints only when their signed corners agree. */
export function readContactBoxCorners(
  wires: AutoMovieGeometryPhysicsPairDistanceTypes.IWires,
): readonly IAutoMovieVector3[] | undefined {
  const corners: IAutoMovieVector3[] = [];
  const edges = physicalBoxEdges;
  for (const [edge, [a, b]] of edges.entries()) {
    const [from, to] = wires.segments[edge]!;
    if (!keep(a, from) || !keep(b, to)) return undefined;
  }
  return corners;

  function keep(index: number, point: IAutoMovieVector3): boolean {
    const previous: IAutoMovieVector3 | undefined = corners[index];
    if (previous === undefined) {
      corners[index] = point;
      return true;
    }
    return (
      Object.is(previous.x, point.x) &&
      Object.is(previous.y, point.y) &&
      Object.is(previous.z, point.z)
    );
  }
}
