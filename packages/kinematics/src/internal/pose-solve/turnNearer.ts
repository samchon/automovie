import {
  AutoMovieGeometryMath,
  AutoMovieGeometryScalarArithmeticOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedLink,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import { isCoupled } from "../joint-keeping/isCoupled";
import type { IPoseProblem } from "./IPoseProblem";

/**
 * Give each joint of three turns the one of its two equal answers that lies nearer to where the
 * solve counts from. A pose of which none changes comes back as it is.
 *
 * Every attitude of such a joint has two answers, `(a, b, c)` and `(a + 180, d - b, c + 180)`, and
 * steps may end at either. Neighbours in time that ended in different ones stand alike, but the
 * way between them turns the link around. Nothing is solved for it.
 */
export function turnNearer(
  { bodies, freedoms, props: { near } }: Pick<IPoseProblem, "bodies" | "freedoms" | "props">,
  pose: IAutoMovieResolvedPose,
): IAutoMovieResolvedPose {
  let isTurned: boolean = false;
  const turned: IAutoMovieResolvedPose = {
    bodies: pose.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const own: IPoseProblem.IBody | undefined = bodies.find(({ body }) => body === one.body);
      if (own === undefined) return one;
      const from: Float64Array = near.bodies.find(({ body }) => body === one.body)!.values;
      let values: Float64Array | undefined;
      if (own.mirrors !== undefined) {
        for (const { first, unknowns, middleSum } of own.mirrors) {
          const other: readonly number[] | null = mirrorAnswer(
            own.rig,
            first,
            middleSum,
            one.values,
            from,
          );
          if (other === null) continue;
          if (own.travel && other.some((value, index) => {
            const bound = own.travel!.get(first + index);
            return bound !== undefined && (value < bound.least || value > bound.most);
          })) continue;
          const cost = (at: (index: number) => number): number => unknowns.reduce((
            sum,
            unknown,
            index,
          ) => {
            const away: number = at(index) - from[first + index]!;
            return sum + freedoms[unknown]!.cost * away * away;
          }, 0);
          if (
            cost((index) => other[index]!) >= cost((index) => one.values[first + index]!)
          )
            continue;
          values ??= one.values.slice();
          values.set(other, first);
          isTurned = true;
        }
      } else {
        for (const link of own.rig.links) {
          if (link.count !== 3) continue;
          const unknowns: readonly number[] = [0, 1, 2].map((index) => own.columns[link.first + index]!);
          if (unknowns.some((unknown) => unknown < 0)) continue;
          const other: readonly number[] | null = otherAnswer(own.rig, link, one.values, from);
          if (other === null) continue;
          if (own.travel && other.some((value, index) => {
            const bound = own.travel!.get(link.first + index);
            return bound !== undefined && (value < bound.least || value > bound.most);
          })) continue;
          const cost = (at: (index: number) => number): number => unknowns.reduce((
            sum,
            unknown,
            index,
          ) => {
            const away: number = at(index) - from[link.first + index]!;
            return sum + freedoms[unknown]!.cost * away * away;
          }, 0);
          if (
            cost((index) => other[index]!) >= cost((index) => one.values[link.first + index]!)
          )
            continue;
          values ??= one.values.slice();
          values.set(other, link.first);
          isTurned = true;
        }
      }
      return values === undefined ? one : { ...one, values };
    }),
  };
  return isTurned ? turned : pose;
}

/** The alternate Euler triple from a precomputed mirror sum, or `null` if out of range. */
function mirrorAnswer(
  rig: IAutoMovieResolvedRig,
  first: number,
  middleSum: number,
  values: Float64Array,
  from: Float64Array,
): readonly number[] | null {
  const v0: number = AutoMovieGeometryScalarArithmeticOperations.nearestCycle(
    values[first]! + 180,
    from[first]!,
    360,
  );
  const c0 = rig.coordinates[first]!;
  if (v0 < c0.least || v0 > c0.most) return null;
  const v1: number = AutoMovieGeometryScalarArithmeticOperations.nearestCycle(
    middleSum - values[first + 1]!,
    from[first + 1]!,
    360,
  );
  const c1 = rig.coordinates[first + 1]!;
  if (v1 < c1.least || v1 > c1.most) return null;
  const v2: number = AutoMovieGeometryScalarArithmeticOperations.nearestCycle(
    values[first + 2]! + 180,
    from[first + 2]!,
    360,
  );
  const c2 = rig.coordinates[first + 2]!;
  if (v2 < c2.least || v2 > c2.most) return null;
  return [v0, v1, v2];
}

/** The other values of a joint with the same attitude, or `null` where it has none in its ranges. */
function otherAnswer(
  rig: IAutoMovieResolvedRig,
  { joint, first }: IAutoMovieResolvedLink,
  values: Float64Array,
  from: Float64Array,
): readonly number[] | null {
  const { motion } = rig.rig.joints![joint]!;
  if (
    motion.type !== "axes" ||
    motion.axes.some((axis) => axis.motion !== "turn")
  )
    return null;
  const [a, b, c] = motion.axes.map(({ direction }) => direction) as [
    IAutoMovieVector3,
    IAutoMovieVector3,
    IAutoMovieVector3,
  ];
  if (
    Math.abs(AutoMovieGeometryVector3.dot(a, b)) > SQUARE ||
    Math.abs(AutoMovieGeometryVector3.dot(b, c)) > SQUARE
  ) return null;
  // Half turns about the outer axes make twice the angle between these about the middle one.
  const between: number = AutoMovieGeometryMath.atan2(
    AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.cross(c, a), b),
    AutoMovieGeometryVector3.dot(c, a),
  );
  const other: readonly number[] = [
    values[first]! + 180,
    2 * between * DEGREE - values[first + 1]!,
    values[first + 2]! + 180,
  ].map((value, index) => AutoMovieGeometryScalarArithmeticOperations.nearestCycle(value, from[first + index]!, 360));
  return other.every((value, index): boolean => {
    const { least, most, by } = rig.coordinates[first + index]!;
    return by === null && least <= value && value <= most && !isCoupled(rig, first + index);
  })
    ? other
    : null;
}

/** Cosine below which two axes are square to each other. */
const SQUARE: number = 1e-9;

const DEGREE: number = 180 / Math.PI;
