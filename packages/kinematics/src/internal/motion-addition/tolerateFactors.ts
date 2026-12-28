import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigFactor,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { lengthOf } from "../least-work/lengthOf";
import type { IAdditionWork } from "./IAdditionWork";
import { UNTOLD } from "./UNTOLD";
import { addLaws } from "./addLaws";
import { constantPieces } from "./constantPieces";
import { greatestSize } from "./greatestSize";
import { lawSize } from "./lawSize";
import { prepareTracks } from "./prepareTracks";
import { readAddition } from "./readAddition";

/**
 * Tell how far the factor of each addition that follows a measure may be wrong.
 *
 * Non-trailing additions are bounded in closed form from the greatest size of their law,
 * their scales and their target weights, without laying their curves. Trailing (`lag`)
 * additions keep the laid pass because their leader's movement decides their size.
 */
export function tolerateFactors(
  props: Omit<AutoMovieKinematicsMotionAddition.IProps, "follows">,
): readonly AutoMovieKinematicsMotionAddition.IFactorTolerance[] {
  const { staging, schedule: { seconds }, pieces, tolerance } = props;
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
  const follow = (addition: number, at: number): AutoMovieKinematicsMotionAddition.IFollowed => ({
    addition,
    values: constantPieces(at, seconds[0]!, seconds[1]!),
  });

  if (!isTrailing) {
    const { trackOf } = prepareTracks(pieces);
    return Array.from(greatest, ([addition, { at, factor }]) => {
      const absFactor: number = Math.abs(factor);
      if (absFactor === 0) return { addition, factor: Infinity };
      const work: IAdditionWork | null = readAddition(
        { ...props, follows: [follow(addition, at)] },
        addition,
        trackOf,
        [],
      );
      if (work === null) return { addition, factor: Infinity };
      const bound: number = closedBound(work);
      if (bound === 0) return { addition, factor: Infinity };
      const share = (asked: number, size: number): number =>
        size === 0 ? Infinity : (asked * absFactor) / size;
      let allowed: number = Infinity;
      for (const { body, coordinate, weight } of work.uses) {
        const size: number = Math.abs(weight) * bound;
        const asked: number =
          coordinateTolerance(staging.bodies[body]!.rig, coordinate, tolerance) ||
          UNTOLD * size;
        allowed = Math.min(allowed, share(asked, size));
      }
      for (const target of work.frames) {
        const stated = work.addition.on[target]!;
        if (stated.type !== "frame") continue;
        if (stated.move !== undefined)
          allowed = Math.min(
            allowed,
            share(tolerance.distance, vectorLength(stated.move) * bound),
          );
        if (stated.turn !== undefined)
          allowed = Math.min(
            allowed,
            share(tolerance.angle, vectorLength(stated.turn) * bound),
          );
      }
      return { addition, factor: allowed };
    });
  }

  // What is wrong with them is told where they are laid with what they measure.
  const bounds = new Map<number, number>();
  const { parts, frames } = addLaws({
    ...props,
    // Only one that trails a coordinate takes anything from the others.
    follows: Array.from(greatest, ([addition, { at }]) => follow(addition, at)),
  }, props.tolerance, undefined, (statement, allowed) => {
    const factor = greatest.get(statement)?.factor;
    if (factor !== undefined && factor !== 0)
      bounds.set(statement, Math.min(bounds.get(statement) ?? Infinity, allowed * Math.abs(factor)));
  }).value;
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

/** Upper bound of a non-trailing addition's magnitude over its interval without laying cubics. */
function closedBound(work: IAdditionWork): number {
  const { addition: { law }, given, end, scales } = work;
  // A negative delay brings the start of a swing forward into its target's interval.
  if (
    law.type === "decay" &&
    work.addition.on.every(({ delay = 0 }) => (given as number) >= end - delay)
  ) return 0;
  if (law.type === "wave") {
    const periods = given as IAutoMovieStagedCurve;
    for (let piece: number = 0; piece < periods.times.length - 1; ++piece) {
      const range = AutoMovieGeometryCubicPieceOperations.cubicRange(
        periods.coefficients,
        4 * piece,
        0,
        periods.times[piece + 1]! - periods.times[piece]!,
      );
      if (range.least <= 0) return 0;
    }
  }
  const base: number = lawSize(work, []);
  if (base === 0) return 0;
  let scaled: number = base;
  for (const scale of scales) {
    scaled *= greatestSize(scale);
    if (scaled === 0) return 0;
  }
  return scaled;
}

function vectorLength({ x, y, z }: IAutoMovieVector3): number {
  return Math.sqrt(x * x + y * y + z * z);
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
