import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { IPoseProblem } from "./IPoseProblem";

/**
 * How far each unknown of a pose is from its value in another one, radians and metres.
 *
 * The turn of a root is the shortest one between both attitudes, in world axes.
 */
export function departPose(
  { bodies, freedoms }: Pick<IPoseProblem, "bodies" | "freedoms">,
  pose: IAutoMovieResolvedPose,
  from: IAutoMovieResolvedPose,
): Float64Array {
  const { multiplyTurns, vectorOfTurn } = AutoMovieGeometryRotationVectorOperations;
  const departure: Float64Array = new Float64Array(freedoms.length);
  for (const { body, root, first, columns } of bodies) {
    const [here, there] = [pose, from].map(
      ({ bodies: all }) => all.find((one) => one.body === body)!,
    ) as [IAutoMovieResolvedPose.IBody, IAutoMovieResolvedPose.IBody];
    if (root) {
      const [a, b] = [here.root, there.root];
      departure[first] = a.position.x - b.position.x;
      departure[first + 1] = a.position.y - b.position.y;
      departure[first + 2] = a.position.z - b.position.z;
      const [p, q] = [a.rotation, b.rotation];
      // Equal attitudes differ by nothing, whatever the rounding of their product is.
      if (p.x !== q.x || p.y !== q.y || p.z !== q.z || p.w !== q.w) {
        const turn: Float64Array = new Float64Array(4);
        multiplyTurns(
          [p.x, p.y, p.z, p.w],
          0,
          [-q.x, -q.y, -q.z, q.w],
          0,
          turn,
          0,
        );
        vectorOfTurn(
          turn[0]!,
          turn[1]!,
          turn[2]!,
          turn[3]!,
          departure,
          first + 3,
        );
      }
    }
    columns.forEach((unknown: number, coordinate: number): void => {
      if (unknown >= 0)
        departure[unknown] = (here.values[coordinate]! - there.values[coordinate]!) / freedoms[unknown]!.scale;
    });
  }
  return departure;
}
