import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import { curveKnots } from "../motion-measuring/curveKnots";

/**
 * Whether two movements lead every body the same way, whatever knots they are written with.
 *
 * Only what a solve reads of the way counts, places, turns and values. Between two knots of either
 * curve the difference is one cubic. It is read at both ends and both thirds, and a cubic within
 * a bound at these four is within 1.64 times that bound everywhere between them.
 *
 * The bound is a tenth of the tolerance of the staging, which laws of the rig have to keep. So a pose
 * that was solved on the one way still meets on the other what it met.
 *
 * @returns `false` too where another holder bears a body, or a link has come off otherwise.
 */
export function isSameWay(
  { bodies, staging: { tolerance } }: Pick<IAutoMovieResolvedStaging, "bodies" | "staging">,
  a: readonly IAutoMovieResolvedPieces[],
  b: readonly IAutoMovieResolvedPieces[],
): boolean {
  return a === b || (a.length === b.length && a.every((one, index) => isSameEntry(one, b[index]!)));

  function isSameEntry(
    one: IAutoMovieResolvedPieces,
    other: IAutoMovieResolvedPieces,
  ): boolean {
    if (one === other) return true;
    const { body, holder, interval, parted } = one;
    if (
      body !== other.body ||
      holder !== other.holder ||
      parted !== other.parted ||
      interval.start !== other.interval.start ||
      interval.end !== other.interval.end
    )
      return false;
    const { rig } = bodies[body]!;
    return isNear(one.place, other.place, tolerance.distance, false) &&
      // Two unit quaternions stand half of their turn apart, and opposite signs name one turn.
      isNear(one.attitude, other.attitude, AutoMovieGeometryMath.radians(tolerance.angle) / 2, true) &&
      one.coordinates.every((curve, coordinate) => isNear(
        (curve ?? one.still[coordinate])!,
        (other.coordinates[coordinate] ?? other.still[coordinate])!,
        AutoMovieKinematicsCoordinateTolerance.read({ rig, coordinate, tolerance }),
        false,
      ));

    /** Compare two curves, or values that stand still, over the time of the entry. */
    function isNear(
      first: IAutoMovieStagedCurve | number | null,
      second: IAutoMovieStagedCurve | number | null,
      allowed: number,
      isAttitude: boolean,
    ): boolean {
      if (first === second) return true;
      if (first === null || second === null) return false;
      const bound: number = SHARE * allowed;
      const { start, end } = interval;
      const knots: readonly number[] = [
        ...new Set([start, end, ...[first, second].flatMap((curve) =>
          typeof curve === "number" ? [] : curveKnots(curve, interval))]),
      ].sort((x, y) => x - y);
      const [here, there] = [new Float64Array(4), new Float64Array(4)];
      const read = (
        curve: IAutoMovieStagedCurve | number,
        at: number,
        side: "left" | "right",
        into: Float64Array,
      ): void => {
        if (typeof curve === "number") into[0] = curve;
        else
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, at, side, into);
      };
      const isNearAt = (at: number, side: "left" | "right"): boolean => {
        read(first, at, side, here);
        read(second, at, side, there);
        let direct: number = 0;
        let flipped: number = 0;
        for (let index: number = 0; index < 4; ++index) {
          const left: number = here[index]!;
          const right: number = there[index]!;
          const difference: number = left - right;
          direct += difference * difference;
          if (isAttitude) {
            const sum: number = left + right;
            flipped += sum * sum;
          }
        }
        return (isAttitude ? Math.min(direct, flipped) : direct) <= bound * bound;
      };
      if (start === end) return isNearAt(start, "right");
      // The final left limit need not be the held value at this instant.
      // An entry may also end at an internal cut of a longer curve.
      const hasRight = (curve: IAutoMovieStagedCurve | number) =>
        typeof curve !== "number" && (curve.terminal !== undefined ||
          curve.repeats !== undefined || end < curve.times.at(-1)!);
      if ((hasRight(first) || hasRight(second)) && !isNearAt(end, "right")) return false;
      return knots.slice(1).every((to, index) => {
        const from: number = knots[index]!;
        const third: number = (to - from) / 3;
        return isNearAt(from, "right") &&
          isNearAt(from + third, "right") &&
          isNearAt(to - third, "left") &&
          isNearAt(to, "left");
      });
    }
  }
}

/** Part of a tolerance to which laws of the rig are held. */
const SHARE: number = 0.1;
