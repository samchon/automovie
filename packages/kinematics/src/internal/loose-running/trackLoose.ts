import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrameLoose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IRootCurves } from "../curve-writing/IRootCurves";
import { fineSpeeds } from "../curve-writing/fineSpeeds";
import { fineTolerance } from "../curve-writing/fineTolerance";
import { fitMotion } from "../curve-writing/fitMotion";
import { tellAt } from "../finding-placing/tellAt";
import { WORLD } from "../frame-moving/WORLD";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { bendsOf } from "../frame-owners/bendsOf";
import { prepareUnmoved } from "../frame-owners/prepareUnmoved";
import type { ILook } from "../leg-solving/ILook";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { requestedInstants } from "../leg-solving/requestedInstants";
import type { ILooseFollowed } from "./ILooseFollowed";
import { followLoose } from "./followLoose";
import { knownOfLoose } from "./knownOfLoose";
import { listLooseReads } from "./listLooseReads";

/**
 * Write every frame on a loose part that a statement reads as curves in the world, so that what
 * reads it is tested between two seconds too.
 *
 * Each is written over the whole time in which the movement knows it. One without a place somewhere
 * in that time gets no curves, and what reads it is told as untested.
 *
 * @param last The last look with the same staging and times, or `null`. While no run came and none of
 *   the bodies on which such a frame lies moved otherwise since then, its curves stand.
 */
export function trackLoose(
  timed: ITimed,
  movement: Pick<IMovement, "pieces" | "masses" | "runs">,
  last: Pick<ILook, "pieces" | "runs" | "followed"> | null,
): readonly AutoMovieKinematicsFrameReading.ITrack[] {
  const { passes, staging, schedule: { seconds } } = timed;
  const { pieces, runs } = movement;
  const reads = listLooseReads(timed).flatMap((read) => {
    const interval: IAutoMovieMotionInterval | null = knownOfLoose(
      timed,
      movement,
      read.frame,
    );
    return interval === null ? [] : [{ ...read, interval }];
  });
  if (reads.length === 0) return [];
  if (
    last !== null &&
    last.runs === runs &&
    prepareUnmoved(staging, last.pieces, pieces)(reads.map(({ frame }) => frame.body))
  )
    return last.followed;
  const followed: ReturnType<typeof followLoose> = followLoose(
    timed,
    movement,
    reads.map(({ frame }) => frame),
  );
  followed.warnings?.forEach((finding) => passes.tell(finding));
  if (!followed.success)
    followed.errors.forEach((finding) => passes.tell(finding));
  if (followed.value === null) return [];
  const { bends, knots, placeAt, bound } = followed.value;
  const cuts: readonly number[] = knots();

  const known: Map<string, ReturnType<ILooseFollowed["placeAt"]>> = new Map();
  const placesAt = (
    second: number,
    side: AutoMovieCompilerSide,
  ): ReturnType<ILooseFollowed["placeAt"]> => {
    const key: string = `${side}/${second}`;
    const places: ReturnType<ILooseFollowed["placeAt"]> = known.get(key) ??
      placeAt(second, side);
    known.set(key, places);
    return places;
  };
  const motionOf = (
    frame: IAutoMovieResolvedFrameLoose,
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<ReturnType<typeof relativeMotion>> => {
    const place = placesAt(second, side).find((one) => one.frame === frame);
    return place?.velocity
      ? {
          success: true,
          value: relativeMotion(WORLD, {
            at: place.at,
            velocity: place.velocity,
          }),
        }
      : { success: false, value: null, errors: [] };
  };
  return reads.flatMap(
    (
      { frame, interval, segments, speeds },
    ): readonly AutoMovieKinematicsFrameReading.ITrack[] => {
      const curves: IAutoMovieStagingResult<IRootCurves> = fitMotion({
        interval,
        bends: [
          ...seconds,
          ...bendsOf(staging, pieces, [frame.body]),
          ...bends,
          ...cuts,
          ...requestedInstants(passes),
        ],
        read: (second, side) => motionOf(frame, second, side),
        bound: (kind, start, end) => bound(frame, kind, start, end),
        tolerance: fineTolerance(staging.staging.tolerance),
        speeds: fineSpeeds(speeds),
        name: "A frame on a loose part",
        tell: tellAt(passes, segments),
      });
      return curves.success ? [{ frame, interval, ...curves.value }] : [];
    },
  );
}
