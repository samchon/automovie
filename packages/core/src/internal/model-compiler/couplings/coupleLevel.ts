import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieVector3,
} from "@automovie/interface";

import { axisAngle } from "../../rotation/quaternion/axisAngle";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { subtract } from "../../vectors/vector3/subtract";
import type { IModelMechanism } from "./IModelMechanism";
import { stepModelTravel } from "./stepModelTravel";

/**
 * The leader's travel that keeps a point of it as high as a turning point, at
 * each step of the turn.
 *
 * The condition is `PointInPlane` of CadQuery `037c089c89`
 * (`cadquery/occ_impl/solver.py`, `point_in_plane_cost`) for a level plane.
 * Along a straight line it is linear in the leader's travel.
 *
 * @param mechanism The two joints, its `held` the turning point.
 * @param range The turn's least and greatest, degrees.
 * @param step Degrees between two rows.
 * @throws {Error} If the leader moves level.
 */
export function coupleLevel(
  { centre, axis, held, toward }: IModelMechanism,
  range: readonly [least: number, most: number],
  step: number,
): IAutoMovieAffordanceCoupling.IPoint[] {
  if (toward.y === 0)
    throw new Error("its leader moves level, so it raises nothing");
  const arm: IAutoMovieVector3 = subtract(held, centre);
  return stepModelTravel(range, step).map(
    (follower: number): IAutoMovieAffordanceCoupling.IPoint => ({
      leader:
        (rotateVector(axisAngle(axis, follower), arm).y - arm.y) / toward.y,
      follower,
    }),
  );
}
