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
  const poseByBody: Map<number, IAutoMovieResolvedPose.IBody> = new Map(
    pose.bodies.map((one) => [one.body, one]),
  );
  const fromByBody: Map<number, IAutoMovieResolvedPose.IBody> = new Map(
    from.bodies.map((one) => [one.body, one]),
  );
  const turn: Float64Array = new Float64Array(4);
  for (const { body, root, first, columns } of bodies) {
    const here: IAutoMovieResolvedPose.IBody = poseByBody.get(body)!;
    const there: IAutoMovieResolvedPose.IBody = fromByBody.get(body)!;
    if (root) {
      const [a, b] = [here.root, there.root];
      departure[first] = a.position.x - b.position.x;
      departure[first + 1] = a.position.y - b.position.y;
      departure[first + 2] = a.position.z - b.position.z;
      const [p, q] = [a.rotation, b.rotation];
      // Equal attitudes differ by nothing, whatever the rounding of their product is.
      if (p.x !== q.x || p.y !== q.y || p.z !== q.z || p.w !== q.w) {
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
    for (let coordinate: number = 0; coordinate < columns.length; ++coordinate) {
      const unknown: number = columns[coordinate]!;
      if (unknown >= 0)
        departure[unknown] =
          (here.values[coordinate]! -
          there.values[coordinate]!) / freedoms[unknown]!.scale;
    }
  }
  return departure;
}
