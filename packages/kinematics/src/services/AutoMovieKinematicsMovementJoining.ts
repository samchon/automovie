import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import * as cutCurveModule from "../internal/curve-writing/cutCurve";
import * as emptylayer from "../internal/frame-adding/EMPTY_LAYER";
import type { IAddedLayer } from "../internal/frame-adding/IAddedLayer";
import type * as iMovedFrame from "../internal/frame-adding/IMovedFrame";
import * as isSameFrameModule from "../internal/frame-moving/isSameFrame";
import type { ILooseRun } from "../internal/loose-running/ILooseRun";
import * as emptyoutside from "../internal/outside-influence/EMPTY_OUTSIDE";
import type { IOutside } from "../internal/outside-influence/IOutside";
import { cutPieces } from "../internal/piece-joining/cutPieces";
import { followPieces } from "../internal/piece-joining/followPieces";
import * as layRunsModule from "../internal/piece-joining/layRuns";

/** Cut and join the curves of movements. */
export namespace AutoMovieKinematicsMovementJoining {
  /** A frame that additions move, with where they want it. */
  export type IMovedFrame = iMovedFrame.IMovedFrame;

  /**
   * Take the part of a curve between two seconds inside it. No value changes.
   *
   * A piece that is cut keeps its cubic, and the one that begins at the cut has it written
   * from there.
   */
  export function cutCurve(
    curve: IAutoMovieStagedCurve,
    start: number,
    end: number,
  ): IAutoMovieStagedCurve {
    return cutCurveModule.cutCurve(curve, start, end);
  }

  /** Take the part of a body's curves between two seconds. No value changes. */
  export function cut(
    pieces: IAutoMovieResolvedPieces,
    interval: IAutoMovieMotionInterval,
  ): IAutoMovieResolvedPieces {
    return cutPieces(pieces, interval);
  }

  /**
   * Write two entries of one body and one holder, the second from the end of the first, as one.
   *
   * No value changes. Where only one of them moves something, it stands in the other one: a coordinate
   * at the number that is stated there, and a root, of which nothing is stated there, at the seam.
   */
  export function follow(
    front: IAutoMovieResolvedPieces,
    behind: IAutoMovieResolvedPieces,
  ): IAutoMovieResolvedPieces {
    return followPieces(front, behind);
  }

  /**
   * Put what moved by itself into the movement that is played.
   *
   * A run gives the root of a free body and the loose joints. Over its seconds these take the place of
   * what was there, and every other coordinate keeps its curve. A link that came off is off for good, also
   * behind the runs, and one that was off already lies where it was before the first of them moves it.
   *
   * @param pieces The movement as it is played, whose entries of one body follow each other.
   */
  export function layRuns(
    pieces: readonly IAutoMovieResolvedPieces[],
    runs: readonly Pick<ILooseRun, "pieces">[],
  ): readonly IAutoMovieResolvedPieces[] {
    return layRunsModule.layRuns(pieces, runs);
  }

  /**
   * Whether two frames are read by the same rule from the same bodies.
   *
   * Each statement has a frame of its own, also where two name one place, so the objects tell
   * nothing.
   */
  export function isSameFrame(
    a: IAutoMovieResolvedFrame,
    b: IAutoMovieResolvedFrame,
  ): boolean {
    return isSameFrameModule.isSameFrame(a, b);
  }

  /** A layer of additions for no seconds. Whoever is handed it lays a new one from their laws. */
  export const EMPTY_LAYER: IAddedLayer = emptylayer.EMPTY_LAYER;

  /** Nothing that pushes from outside, as before anything was measured. */
  export const EMPTY_OUTSIDE: IOutside = emptyoutside.EMPTY_OUTSIDE;
}
