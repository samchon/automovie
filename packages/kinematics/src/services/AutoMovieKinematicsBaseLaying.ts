import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IKeyedCurves } from "../internal/least-work/IKeyedCurves";
import { layBases } from "../internal/least-work/layBases";
import { writeKeyed } from "../internal/least-work/writeKeyed";
import type { AutoMovieKinematicsFrameReading } from "./AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsMotionDemand } from "./AutoMovieKinematicsMotionDemand";

/** Turn the declared base movements into curves. */
export namespace AutoMovieKinematicsBaseLaying {
  /** The keyed cubics carried from one edition into the next one. */
  export interface IEdition {
    readonly pieces: readonly IAutoMovieResolvedPieces[];
    readonly curves: readonly IKeyedCurves.IWay[];
  }

  /** What is asked. */
  export interface IProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /**
     * Way of each root that a path or its mass carries, over the whole time. A
     * base states its root's places in it.
     */
    readonly carried: readonly IAutoMovieResolvedPieces[];

    /**
     * Frames of the movements without some statements, in which a base may state its root.
     * Absent, none is known, and a base that names one is left out.
     */
    readonly tracks?: readonly AutoMovieKinematicsFrameReading.ITrack[];

    /**
     * What of the motion is read. Absent or `null`, every body is laid. When given, only
     * demanded bodies and the bodies their root frames follow are laid.
     */
    readonly demand?: AutoMovieKinematicsMotionDemand.IDemand | null;

    /**
     * Seconds at which the curves have to give the movement itself. Each fit has a knot there, read from its
     * law on both sides. Those outside of a body's time are left out. Absent, only the bends are knots.
     */
    readonly instants?: readonly number[];
  }

  /**
   * Lay all bases of a staging over its time.
   *
   * It returns one entry for each body, over the time in which it exists, in the
   * order of the staging. Between keys the value follows the pace of the base. A
   * pace that passes its end leads a coordinate on behind its last key until the
   * movement is over, while the base lasts, and it rests there. At an earlier key
   * that rate runs out beside the next movement. An even, a fastest and a damped pace
   * go straight from key to key. An even and a fastest one go through a key that states no
   * rate at the speed that both ways beside it give, and rest where the value turns back and at
   * the last key. A damped one rests at each that states none. A value of a share goes to its parts, by their stated shares or by the least sum of their
   * comfort, and so do the limits of a fastest pace.
   *
   * A root is laid along its way, and the places of a base count in that way. A base
   * that names a frame counts in it, wherever other bases and ways lead that frame.
   * Behind the base the frame lets go of the root, which comes to rest on its way or in
   * the world.
   * Where roots follow each other in a circle, one of them is laid without the others.
   *
   * Coordinates that no base names follow through the couplings of the rig: by a table,
   * by a sum with one value, and as the two last ones of a ring that stays in a plane.
   * A follower with another stated start stays there, and the check of the bases finds
   * what it breaks.
   *
   * What a base states of a coordinate is exact, except for a damped pace that takes up a
   * rate beside its way. That one, a root in a moving frame, a turn at an even, a
   * fastest or a damped pace, a ring and the corners of a table are written in cubics
   * within half the tolerance. The rates of what moves them prove this at every second,
   * not only at those that were read. A projection and a frame between others can jump. A root
   * in one of these has such rates wherever no jump is possible. Elsewhere, and on a hull, a
   * mesh, a height grid or graded ground, it is written from single seconds, and an
   * `undecided` warning names the time. So does any other fit whose rates leave it open.
   * At each of `instants` such a curve still has the value and the rate that its law gives.
   *
   * Where one base takes over from another, both are blended over its ramp with
   * continuous value and rate, turns by the shortest way. Before every base a
   * coordinate keeps the value with which its body starts, and behind one the value at
   * which it came to rest. One that still moves at the end of a base does so over twice
   * its rate divided by the greatest acceleration that the rig states, or over the time
   * of its last piece where the rig states none. One that no base names has no curve,
   * and neither has a root without a base and without a way.
   *
   * It solves nothing: no relation and no range is looked at. So the result needs no
   * rounds and changes only where a key, a moment or a way changes.
   *
   * What cannot be kept is told by an error, and the curves stand beside it. A base
   * without a ramp whose first value differs from a stated one before it by more than the
   * tolerance jumps there. A smaller difference runs out until the next key. Where two bases
   * claim one coordinate at one time without a ramp, the one that is stated first counts,
   * and the other one before and behind it. Of two values of one second the first counts.
   * Keys that their pace cannot join, such as those of a fastest pace without an acceleration
   * or with a rate that the pace cannot take up, are joined by cubics as those of a keyed
   * pace. A fastest pace that has too little time keeps its seconds, and its limits give way.
   * A share without parts goes in even ones. Places in a frame that cannot be followed are
   * left out.
   *
   * The cost grows with the keys and the passes, and for a root in a moving frame and a
   * ring with the pieces that the tolerance needs.
   */
  export function lay(
    props: IProps,
  ): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]> {
    return layBases(props);
  }

  /** Lay the same bases, handing the next edition just the finished curves. */
  export function revise(
    props: IProps,
    before: IEdition | undefined,
  ): IAutoMovieStagingResult<IEdition, IEdition> {
    const writer = writeKeyed(before?.curves ?? []);
    const answer = layBases(props, writer.write);
    return {
      ...answer,
      value: { pieces: answer.value, curves: writer.finish() },
    };
  }
}
