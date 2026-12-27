import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedPose,
} from "@automovie/interface";

import { lengthOf } from "../least-work/lengthOf";
import type { IPoseProblem } from "./IPoseProblem";
import { settleValues } from "./settleValues";

/**
 * Take a step on a pose and bring it into what the rigs admit.
 *
 * A step adds to places and values and turns a root in world axes about its own origin.
 * Bodies and coordinates without unknowns keep every bit, and so does all of the pose when
 * the step is 0 and nothing has to be cut.
 *
 * @param step One number for each unknown, radians or metres.
 */
export function movePose(
  { bodies, bodyIndex, freedoms }: Pick<IPoseProblem, "bodies" | "bodyIndex" | "freedoms">,
  pose: IAutoMovieResolvedPose,
  step: Float64Array,
): IAutoMovieResolvedPose {
  const { turnOfVector, multiplyTurns } = AutoMovieGeometryRotationVectorOperations;
  const byBody: ReadonlyMap<number, IPoseProblem.IBody> =
    bodyIndex ?? new Map(bodies.map((one) => [one.body, one]));
  const turn: Float64Array = new Float64Array(4);
  return {
    bodies: pose.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const own: IPoseProblem.IBody | undefined = byBody.get(one.body);
      if (own === undefined) return one;
      const { first, columns } = own;
      let { position, rotation } = one.root;
      if (own.root) {
        const [a, b, c] = [step[first]!, step[first + 1]!, step[first + 2]!];
        if (a !== 0 || b !== 0 || c !== 0)
          position = { x: position.x + a, y: position.y + b, z: position.z + c };
        const [x, y, z] = [step[first + 3]!, step[first + 4]!, step[first + 5]!];
        if (x !== 0 || y !== 0 || z !== 0) {
          turnOfVector(x, y, z, turn, 0);
          multiplyTurns(
            turn,
            0,
            [rotation.x, rotation.y, rotation.z, rotation.w],
            0,
            turn,
            0,
          );
          const length: number = lengthOf(turn);
          const turned: IAutoMovieQuaternion = {
            x: turn[0]! / length,
            y: turn[1]! / length,
            z: turn[2]! / length,
            w: turn[3]! / length,
          };
          rotation = turned;
        }
      }
      const values: Float64Array = one.values.slice();
      for (
        let coordinate: number = 0;
        coordinate < columns.length;
        ++coordinate
      ) {
        const unknown: number = columns[coordinate]!;
        if (unknown >= 0 && step[unknown] !== 0)
          values[coordinate] = values[coordinate]! + step[unknown]! * freedoms[unknown]!.scale;
      }
      settleValues(own, values);
      return { ...one, root: { position, rotation }, values };
    }),
  };
}
