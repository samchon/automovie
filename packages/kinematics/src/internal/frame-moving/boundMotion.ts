import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { basedFrames } from "../frame-reading/basedFrames";
import { sameContent } from "../frame-reading/sameContent";
import { carryVariation } from "../least-work/carryVariation";
import { movingFrame } from "../least-work/movingFrame";
import type { ITimed } from "../leg-solving/ITimed";
import type { RateBound } from "../mass-movement/RateBound";
import { cutAtPartings } from "./cutAtPartings";

/** Lengths of the numbers and of their rates for what stands in a frame as the frame itself does. */
const STANDING: Readonly<Record<"place" | "attitude", Float64Array>> = {
  place: new Float64Array(5),
  attitude: Float64Array.of(1, 0, 0, 0, 0),
};

/** Bounds of a frame in the world. */
interface IBoundMotion {
  /** Seconds at which a curve behind the frame has a knot, in any order. */
  readonly knots: readonly number[];

  /** Bounds of the frame itself over a part without a knot. */
  readonly rates: (start: number, end: number) => RateBound;

  /**
   * Bound a place or an attitude in the world over a part without a knot, as `IFitProof.rates` does.
   *
   * @param own Lengths of what is stated in the axes of the frame, by default those of the frame itself.
   */
  readonly bound: (kind: "place" | "attitude", start: number, end: number, own?: Float64Array) => Float64Array | null;
}

/**
 * Prepare to bound a frame as `frameMotion` reads it, for a curve that is fitted to it. Answer `null` for a frame
 * without a bound.
 *
 * The links follow cubics, so the product rule bounds the first four rates of the frame between two of their knots.
 * The greatest error of a cubic with both ends right follows from the fourth one. A common mass is the mean of the
 * links, and an aim the unit direction between two frames as long as they stay apart.
 *
 * A frame of the bases and one on a loose part follow a track and not these pieces, so the cubics of the track bound
 * them. Without the track they have no bound. One between others can jump where two directions lead alike, and a
 * projection where its line meets another face. Their bound is `null` where it is not proved that they do not.
 *
 * @param timed.tracks The frames with curves of their own. Absent, there are none.
 * @param pieces The movement in which the frame is read.
 */
export function boundMotion(
  { staging, schedule, tracks = [] }: Pick<ITimed, "staging" | "schedule"> & Partial<Pick<ITimed, "tracks">>,
  pieces: readonly IAutoMovieResolvedPieces[],
  frame: IAutoMovieResolvedFrame,
): IBoundMotion | null {
  if (basedFrames([frame]).some((based) => !tracks.some((one) => sameContent(one.frame, based)))) return null;
  const moving: ReturnType<typeof movingFrame> = movingFrame(
    { staging, schedule, pieces: cutAtPartings(pieces), tracks: tracks.map(nameTrack) },
    nameBases(frame),
  );
  // The place and the attitude are fitted one after the other over the same parts.
  const known: Map<string, RateBound> = new Map();
  const rates = (start: number, end: number): RateBound => {
    const key: string = `${start}:${end}`;
    let one: RateBound | undefined = known.get(key);
    if (one === undefined) {
      one = moving.rates(start, end);
      known.set(key, one);
    }
    return one;
  };
  return {
    knots: moving.knots,
    rates,
    bound: (kind, start, end, own = STANDING[kind]) => carryVariation(kind, rates(start, end), own),
  };
}

/**
 * State that each frame of the bases leaves out no statement.
 *
 * `movingFrame` takes a frame that says nothing of it for one of the movement that it reads. That holds while the
 * bases are laid. Here the movement can have corrections, and only the track of the frame knows the bases.
 */
function nameBases(frame: IAutoMovieResolvedFrame): IAutoMovieResolvedFrame {
  if (frame.type !== "derived") return frame;
  return frame.rule.type === "base" ? nameBase(frame) : { ...frame, of: frame.of.map(nameBases) };
}

/** Name the frame of a track as `nameBases` names the one that reads it. */
function nameTrack(track: AutoMovieKinematicsFrameReading.ITrack): AutoMovieKinematicsFrameReading.ITrack {
  return track.frame.type === "derived" ? { ...track, frame: nameBase(track.frame) } : track;
}

function nameBase(frame: IAutoMovieResolvedFrameDerived): IAutoMovieResolvedFrameDerived {
  const { rule } = frame;
  return rule.type === "base" && rule.without === undefined
    ? { ...frame, rule: { ...rule, without: [] } }
    : frame;
}
