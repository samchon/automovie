import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigFactor,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { lengthOf } from "../least-work/lengthOf";
import { UNTOLD } from "./UNTOLD";
import { addLaws } from "./addLaws";
import { constantPieces } from "./constantPieces";
import { greatestSize } from "./greatestSize";

/**
 * Tell how far the factor of each addition that follows a measure may be wrong.
 *
 * These additions are laid once with the greatest factor of their tables. What one then adds,
 * divided by that factor, is its greatest movement at a factor of 1, and the tolerance of what
 * it moves divided by that is the answer. A coordinate that trails takes what the others bring to
 * the one ahead, so it counts too.
 */
export function tolerateFactors(
  props: Omit<AutoMovieKinematicsMotionAddition.IProps, "follows">,
): readonly AutoMovieKinematicsMotionAddition.IFactorTolerance[] {
  const { staging, schedule: { seconds }, tolerance } = props;
  const greatest: ReadonlyMap<number, IAutoMovieRigFactor> = new Map(
    Array.from(props.additions).flatMap((number) => {
      const { statement } = staging.statements[number]!;
      return statement.type === "addition" && statement.follows !== undefined
        ? [
            [number, statement.follows.factors.reduce((most, row) => (Math.abs(row.factor) > Math.abs(most.factor) ? row : most))] as const,
          ]
        : [];
    }),
  );
  if (greatest.size === 0) return [];
  const isTrailing: boolean = Array.from(greatest.keys()).some((number) => {
    const { statement } = staging.statements[number]!;
    return statement.type === "addition" && statement.law.type === "lag";
  });
  // What is wrong with them is told where they are laid with what they measure.
  const bounds = new Map<number, number>();
  const { parts, frames } = addLaws({
    ...props,
    // Only one that trails a coordinate takes anything from the others.
    additions: isTrailing ? props.additions : Int32Array.from(greatest.keys()),
    follows: Array.from(greatest, ([addition, { at }]) => ({
      addition,
      values: constantPieces(at, seconds[0]!, seconds[1]!),
    })),
  }, props.tolerance, undefined, isTrailing ? (statement, allowed) => {
    const factor = greatest.get(statement)?.factor;
    if (factor !== undefined && factor !== 0)
      bounds.set(statement, Math.min(bounds.get(statement) ?? Infinity, allowed * Math.abs(factor)));
  } : undefined).value;
  return Array.from(greatest, ([addition, { factor }]) => {
    const share = (asked: number, size: number): number => (size === 0 ? Infinity : (asked * Math.abs(factor)) / size);
    return {
      addition,
      factor: Math.min(
        bounds.get(addition) ?? Infinity,
        ...parts.filter(({ statement }) => statement === addition).map((
          { body, coordinate, curve },
        ) => {
          const size: number = greatestSize(curve);
          return share(coordinateTolerance(staging.bodies[body]!.rig, coordinate, tolerance) || UNTOLD * size, size);
        }),
        ...frames.filter((one) => one.addition === addition).flatMap((
          { move, turn },
        ) => [
          share(tolerance.distance, greatestLength(move)), share(tolerance.angle, greatestLength(turn)),
        ]),
      ),
    };
  });
}

/** The greatest length of a curve of three numbers that keeps to one line through 0. */
function greatestLength(
  { times, coefficients }: IAutoMovieStagedCurve,
): number {
  const most: number[] = [0, 0, 0];
  for (let piece: number = 0; piece < times.length - 1; ++piece)
    for (let axis: number = 0; axis < 3; ++axis) {
      const range = AutoMovieGeometryCubicPieceOperations.cubicRange(
        coefficients,
        4 * (3 * piece + axis),
        0,
        times[piece + 1]! - times[piece]!,
      );
      most[axis] = Math.max(most[axis]!, -range.least, range.greatest);
    }
  return lengthOf(most);
}
