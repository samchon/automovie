import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieVector3,
} from "@automovie/interface";

import { axisAngle } from "../../rotation/quaternion/axisAngle";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { solveCirclePlane } from "../../rotation/rotationOperations/solveCirclePlane";
import { addScaled } from "../../vectors/vector3/addScaled";
import { distance } from "../../vectors/vector3/distance";
import { dot } from "../../vectors/vector3/dot";
import { subtract } from "../../vectors/vector3/subtract";
import type { IModelMechanism } from "./IModelMechanism";

/**
 * The turn that keeps a line's length while its other end is drawn.
 *
 * Each turn is subproblem 3, "Circle and sphere", of IK-Geo `a3a1675`
 * (`matlab/+subproblem/sp_3.m`, BSD-3-Clause), which it solves as the circle and
 * plane of {@link solveCirclePlane}. Of its two answers the one at rest is kept
 * throughout.
 *
 * Rows are halved until the line between two of them keeps its length within its
 * radius at their middle, as `QuasiFleche` of OCCT `e9852726ce`
 * (`GCPnts_QuasiUniformDeflection.cxx`, idea only) halves a chord until its
 * middle lies within a deflection of the curve's.
 *
 * @param range The drawn joint's least and greatest travel, metres.
 * @param radius The line's radius, metres.
 * @throws {Error} If the line cannot reach at some travel, or is stretched
 *   straight out from the axis at rest.
 */
export function coupleLine(
  { centre, axis, held, drawn, toward }: IModelMechanism,
  [least, most]: readonly [least: number, most: number],
  radius: number,
): IAutoMovieAffordanceCoupling.IPoint[] {
  const length: number = distance(held, drawn);
  const arm: IAutoMovieVector3 = subtract(held, centre);
  function end(leader: number): IAutoMovieVector3 {
    return subtract(addScaled(drawn, toward, leader), centre);
  }
  function solve(leader: number): number[] {
    const far: IAutoMovieVector3 = end(leader);
    return solveCirclePlane(
      far,
      arm,
      axis,
      (dot(arm, arm) + dot(far, far) - length * length) / 2,
    );
  }

  const [first, second] = solve(0);
  if (first === undefined || second === undefined)
    throw new Error("its line is stretched straight at rest, so it may turn either way");
  const branch: number = Math.abs(first) < Math.abs(second) ? 0 : 1;
  const rest: number = branch === 0 ? first : second;
  function row(leader: number): IAutoMovieAffordanceCoupling.IPoint {
    const turns: number[] = solve(leader);
    const turn: number | undefined = turns[branch] ?? turns[0];
    if (turn === undefined)
      throw new Error(
        `its line of ${length} m cannot reach when its other end is drawn ${leader} m`,
      );
    return { leader, follower: ((turn - rest) * 180) / Math.PI };
  }
  /** The rows after `from` up to `to`. */
  function divide(
    from: IAutoMovieAffordanceCoupling.IPoint,
    to: IAutoMovieAffordanceCoupling.IPoint,
  ): IAutoMovieAffordanceCoupling.IPoint[] {
    const middle: number = (from.leader + to.leader) / 2;
    if (!(middle > from.leader && middle < to.leader))
      throw new Error(`its turn jumps when its line is drawn ${middle} m`);
    const read: IAutoMovieVector3 = rotateVector(
      axisAngle(axis, (from.follower + to.follower) / 2),
      arm,
    );
    if (Math.abs(distance(read, end(middle)) - length) <= radius) return [to];
    const half: IAutoMovieAffordanceCoupling.IPoint = row(middle);
    return [...divide(from, half), ...divide(half, to)];
  }
  const start: IAutoMovieAffordanceCoupling.IPoint = row(least);
  return [start, ...divide(start, row(most))];
}
