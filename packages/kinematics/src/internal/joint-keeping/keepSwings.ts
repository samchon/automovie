import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import { requestedInstants } from "../leg-solving/requestedInstants";
import { ballOfSwing } from "../motion-measuring/ballOfSwing";
import { keepSwing } from "./keepSwing";
import { prescribedAt } from "./prescribedAt";

/**
 * Keep the swing of each ball inside its border between the seconds at which it was solved.
 *
 * Each number of a swing has its own way and clock, so two that both keep to their ranges can pass the border
 * together on the way between two poses that keep to it. Where a wish asks for one of both itself, the solve
 * decides. So it does where the bases alone lead both past the border, because that is what is declared.
 *
 * @param corrections What solves have laid on the joints. It is in `pieces` already.
 * @param stopped Receives the curves before the rest where a later correction will be added.
 * @param tell Receives for the first number of a swing the time in which the way along its border was compared at
 * single seconds alone.
 */
export function keepSwings(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  corrections: readonly IAutoMovieResolvedPieces[],
  stopped: (
    body: number,
    curves: ReadonlyMap<number, IAutoMovieStagedCurve>,
  ) => void,
  tell?: (
    body: number,
    unproved: ReadonlyMap<number, IAutoMovieMotionInterval>,
  ) => void,
): readonly IAutoMovieResolvedPieces[] {
  const { staging } = timed;
  const { tolerance } = staging.staging;
  return pieces.map((one): IAutoMovieResolvedPieces => {
    const { interval, still } = one;
    const { rig } = staging.bodies[one.body]!;
    if (interval.start >= interval.end) return one;
    let coordinates: (IAutoMovieStagedCurve | null)[] | undefined;
    const before: Map<number, IAutoMovieStagedCurve> = new Map();
    const unproved: Map<number, IAutoMovieMotionInterval> = new Map();
    for (const [x, { motion }] of rig.coordinates.entries()) {
      const y: number = x + 1;
      if (
        motion !== "swing-x" || (one.coordinates[x] === null && one.coordinates[y] === null)
      )
        continue;
      const curveOf = (number: number): IAutoMovieStagedCurve =>
        one.coordinates[number] ?? standCurve("scalar", [still[number]!], interval);
      const curves: readonly [IAutoMovieStagedCurve, IAutoMovieStagedCurve] = [curveOf(x), curveOf(y)];
      const [wishX, wishY] = [prescribedAt(timed, one.body, x, "wish"), prescribedAt(timed, one.body, y, "wish")];
      const [baseX, baseY] = [prescribedAt(timed, one.body, x, "base"), prescribedAt(timed, one.body, y, "base")];
      const isCorrected = (second: number): boolean => corrections.some((
        other,
      ) =>
        other.body === one.body && other.interval.start <= second && second <= other.interval.end &&
        (other.coordinates[x] !== null || other.coordinates[y] !== null));
      const spans: IAutoMovieMotionInterval[] = [];
      const kept: ReturnType<typeof keepSwing> = keepSwing(
        ballOfSwing(rig, x),
        { x: rig.coordinates[x]!, y: rig.coordinates[y]! },
        curves,
        (second) => wishX(second) || wishY(second) || (baseX(second) && baseY(second) && !isCorrected(second)),
        AutoMovieKinematicsCoordinateTolerance.allowance({ rig, coordinate: x, tolerance }),
        SLACK,
        tolerance.time,
        (start: number, end: number): void => {
          spans.push({ start, end });
        },
        requestedInstants(timed.passes),
      );
      if (kept === null) continue;
      if (spans.length > 0)
        unproved.set(x, {
          start: Math.min(...spans.map(({ start }) => start)),
          end: Math.max(...spans.map(({ end }) => end)),
        });
      coordinates ??= [...one.coordinates];
      kept.forEach((curve, slot) => {
        coordinates![x + slot] = curve;
        before.set(x + slot, curves[slot]!);
      });
    }
    if (coordinates === undefined) return one;
    stopped(one.body, before);
    if (unproved.size > 0) tell?.(one.body, unproved);
    return { ...one, coordinates };
  });
}

/** Share past a border that counts as none, so that rounding asks for no rest. */
const SLACK: number = 1e-6;
