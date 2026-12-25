import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IRootCurves } from "../curve-writing/IRootCurves";
import { fineTolerance } from "../curve-writing/fineTolerance";
import { fitMotion } from "../curve-writing/fitMotion";
import { joinKnots } from "../curve-writing/joinKnots";
import { bendsOf } from "../frame-owners/bendsOf";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { lateBends } from "../frame-owners/lateBends";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseFollowed } from "../loose-running/ILooseFollowed";
import type { IMoving } from "./IMoving";
import { WORLD } from "./WORLD";
import { frameMotion } from "./frameMotion";
import { relativeMotion } from "./relativeMotion";

/**
 * Write several frames of one movement as curves, each with one set of knots for place and
 * attitude.
 *
 * They are read together, so a body with many links is swept once for a second. The error is a
 * small part of the tolerance, because forces and touches are judged by these places.
 *
 * @param props.interval Seconds in which every body exists from which the frames are read.
 * @param props.within The frame in whose axes they are written, or `null` for the world.
 * @param props.loose Tells where the frames on loose parts are among them. Absent, one of them
 *   has no place.
 * @param props.name What moves, for a finding.
 * @param props.tell Takes a finding without a place.
 */
export function trackFrames(props: {
  readonly timed: Pick<ITimed, "passes" | "staging" | "schedule">;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly frames: readonly IAutoMovieResolvedFrame[];
  readonly within: IAutoMovieResolvedFrame | null;
  readonly interval: IAutoMovieMotionInterval;
  readonly loose?: ILooseFollowed;
  readonly name: string;
  readonly tell: IPasses["tell"];
}): IAutoMovieStagingResult<readonly IRootCurves[]> {
  const { timed, pieces, frames, within, interval, loose, name, tell } = props;
  const { staging, schedule: { seconds } } = timed;
  const asked: readonly IAutoMovieResolvedFrame[] = within === null
    ? frames
    : [...frames, within];
  // A frame that is made of others may read what its bodies carry, and that changes at moments.
  const bends: readonly number[] = lateBends([
    ...(asked.some(({ type }) => type === "derived")
      ? [...seconds, ...bendsOf(staging, pieces, staging.bodies.keys())]
      : bendsOf(staging, pieces, asked.flatMap(bodiesOfFrame))),
    ...(loose?.bends ?? []),
  ], asked);
  const known: Map<string, IAutoMovieStagingResult<readonly IMoving[]>> = new Map();
  const readAll = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<readonly IMoving[]> => {
    const key: string = `${side}/${second}`;
    const before: IAutoMovieStagingResult<readonly IMoving[]> | undefined = known.get(
      key,
    );
    if (before !== undefined) return before;
    const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      asked,
      second,
      side,
      loose?.placeAt,
    );
    known.set(key, read);
    return read;
  };

  const tracks: IRootCurves[] = [];
  for (const index of frames.keys()) {
    const curves: IAutoMovieStagingResult<IRootCurves> = fitMotion({
      interval,
      bends,
      read: (second, side) => {
        const read: IAutoMovieStagingResult<readonly IMoving[]> = readAll(
          second,
          side,
        );
        if (!read.success) return read;
        return {
          success: true,
          value: relativeMotion(
            within === null ? WORLD : read.value.at(-1)!,
            read.value[index]!,
          ),
        };
      },
      tolerance: fineTolerance(staging.staging.tolerance),
      name,
      tell,
    });
    if (!curves.success) return curves;
    tracks.push(joinKnots(curves.value));
  }
  return { success: true, value: tracks };
}
