import { AutoMovieGeometryVector3 } from "@automovie/geometry";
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
import { frameBends } from "../frame-owners/frameBends";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { requestedInstants } from "../leg-solving/requestedInstants";
import type { ILooseFollowed } from "../loose-running/ILooseFollowed";
import type { IMoving } from "./IMoving";
import { WORLD } from "./WORLD";
import { boundFrames } from "./boundFrames";
import { frameMotion } from "./frameMotion";
import { relativeMotion } from "./relativeMotion";

/**
 * Write several frames of one movement as curves, each with one set of knots for place and
 * attitude.
 *
 * They are read together, so a body with many links is swept once for a second. Its links are bounded
 * together between these seconds too. A time over which nothing bounds a frame is told. The error is a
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
  readonly timed: Pick<ITimed, "passes" | "staging" | "schedule"> & Partial<Pick<ITimed, "tracks">>;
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
  const bounds: ReturnType<typeof boundFrames> = boundFrames(timed, pieces, frames, within, loose);
  const timeline = { ...timed, framePieces: bounds.framePieces };
  const bends = [
    ...frameBends(
      staging,
      seconds,
      pieces,
      asked,
      interval,
      [],
      loose && [...loose.bends, ...loose.knots()],
    ),
    ...bounds.knots,
    ...requestedInstants(timed.passes),
  ];
  // fitMotion shares each reading between place and attitude. Keep only the
  // other frames that can still use it, for this call and this side alone.
  const pending = new Map<string, {
    readonly origin: IMoving;
    readonly first: number;
    readonly rest: (IMoving | undefined)[];
  }>();
  const tracks: IRootCurves[] = [];
  for (const index of frames.keys()) {
    /** Metres between the frame and the one that sees it, by the seconds at which a part can begin. */
    const apart: Map<number, number> = new Map();
    const seen = (origin: IMoving, moving: IMoving, second: number, side: AutoMovieCompilerSide): IRelative => {
      const value: IRelative = relativeMotion(origin, moving);
      if (within !== null && side === "right") {
        const { values } = value.place;
        apart.set(second, AutoMovieGeometryVector3.length({ x: values[0]!, y: values[1]!, z: values[2]! }));
      }
      return value;
    };
    const curves: IAutoMovieStagingResult<IRootCurves> = fitMotion({
      interval,
      bends,
      bound: (kind, start, end) => bounds.bound(index, kind, start, end, apart.get(start)),
      read: (second, side) => {
        const key = pending.size || index + 1 < frames.length
          ? `${side}/${Object.is(second, -0) ? "-0" : second}` : "";
        const prior = pending.get(key);
        if (prior !== undefined) {
          const slot = index - prior.first;
          const moving = prior.rest[slot]!;
          prior.rest[slot] = undefined;
          if (index + 1 === frames.length) pending.delete(key);
          return { success: true, value: seen(prior.origin, moving, second, side) };
        }
        const read = frameMotion(timeline, pieces, asked, second, side, loose?.placeAt);
        if (!read.success) return read;
        for (const warning of read.warnings ?? []) tell(warning, second);
        const origin = within === null ? WORLD : read.value.at(-1)!;
        if (index + 1 < frames.length)
          pending.set(key, { origin, first: index + 1, rest: read.value.slice(index + 1, frames.length) });
        return { success: true, value: seen(origin, read.value[index]!, second, side) };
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

type IRelative = ReturnType<typeof relativeMotion>;
