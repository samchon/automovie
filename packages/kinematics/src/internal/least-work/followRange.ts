import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveKnot } from "./ICurveKnot";
import { foldCurve } from "./foldCurve";
import { followLed } from "./followLed";
import { pushCurve } from "./pushCurve";
import { readKnot } from "./readKnot";
import { roundCorners } from "./roundCorners";

/**
 * Let the one open coordinate of a sum with a range go along with a bound that bears on it from the
 * begin on, or give `null` where nothing pushes it.
 *
 * A one-way catch and a slack that is used up are such sums. While the others move against the bound
 * it takes the coordinate along, and when they move away the coordinate stands. A bound that is met
 * only later, or a coordinate that moves by itself there, is left to the correction, because the way
 * into the contact is then a choice.
 *
 * @param coupling A plain coupling, as `engageTies` gives it.
 * @param isKnown Whether the movement of a coordinate is laid already.
 * @param interval From the second at which the coordinate stands at its value on.
 * @param tolerance Greatest difference of two values of a coordinate that are one.
 * @param shortest Seconds below which nothing is halved any more.
 * @param tell Receives the coordinate and both ends of what was written of the bound without a proof.
 * @param instants Seconds at which the bound is read from its law.
 * @returns The coordinate with its curve over the interval, `null` when nothing pushes it, and
 *   `undefined` while more than one coordinate is open.
 */
export function followRange(
  rig: IAutoMovieResolvedRig,
  coupling: IAutoMovieResolvedRig.ICoupling,
  isKnown: (coordinate: number) => boolean,
  joints: Pick<IAutoMovieResolvedPieces, "coordinates" | "still">,
  interval: IAutoMovieMotionInterval,
  tolerance: (coordinate: number) => number,
  shortest: number,
  tell?: (coordinate: number, start: number, end: number) => void,
  instants: readonly number[] = [],
): readonly [coordinate: number, curve: IAutoMovieStagedCurve] | null | undefined {
  if (coupling.type !== "sum" || coupling.least === coupling.most) return null;
  const { least, most, coordinates, factors } = coupling;
  const bound: number = least > -Infinity ? least : most;
  if (Math.abs(bound) === Infinity) return null;
  // With one value in place of its range the sum gives where that bound lies.
  const edge: IAutoMovieResolvedRig.ISum = {
    ...coupling,
    least: bound,
    most: bound,
  };
  const open: readonly number[] = AutoMovieGeometryRigRoomOperations.followersOf(edge).filter(
    (one: number): boolean => !isKnown(one),
  );
  if (open.length === 0) return null;
  const follower: number = open[0]!;
  const leaders: readonly number[] = AutoMovieGeometryRigRoomOperations.leadersOf(edge, follower);
  if (!leaders.every(isKnown)) return undefined;
  const near: number = tolerance(follower);
  const laid: IAutoMovieStagedCurve | Float64Array | null = followLed(
    rig,
    { coupling: edge, follower, leaders },
    joints,
    interval,
    near,
    shortest,
    undefined,
    (start: number, end: number): void => tell?.(follower, start, end),
    instants,
  );
  if (laid === null || laid instanceof Float64Array) return null;

  const own: number = factors[coordinates.indexOf(follower)]!;
  const slack: number = (most - least) / Math.abs(own);
  // A greater sum is a greater value only with a factor above 0.
  const isLow: boolean = (bound === least) === (own > 0);
  const curve: IAutoMovieStagedCurve | null = joints.coordinates[follower]!;
  const begin: ICurveKnot = curve === null
    ? { second: interval.start, value: [joints.still[follower]!], rate: [0] }
    : readKnot(curve, interval.start, "right");
  const value: number = begin.value[0]!;
  const first: number = readKnot(laid, interval.start, "right").value[0]!;
  const other: number = isLow ? first + slack : first - slack;
  if (Math.min(Math.abs(value - first), Math.abs(value - other)) > near)
    return null;
  const pushed: IAutoMovieStagedCurve | null = pushCurve(
    laid,
    isLow ? { least: 0, most: slack } : { least: -slack, most: 0 },
    value,
    interval,
  );
  if (pushed === null) return null;
  const folded: IAutoMovieStagedCurve | Float64Array = foldCurve(
    roundCorners(pushed, near),
  );
  return folded instanceof Float64Array ? null : [follower, folded];
}
