import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingPhasePose } from "../group/IAutoMovieStagingPhasePose";
import type { IAutoMovieStagingKeys } from "../keys/IAutoMovieStagingKeys";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";
import type { IAutoMovieStagingInterval } from "../term/IAutoMovieStagingInterval";
import type { IAutoMovieStagingPace } from "../term/IAutoMovieStagingPace";
import type { IAutoMovieStagingBaseCorrection } from "./IAutoMovieStagingBaseCorrection";
import type { IAutoMovieStagingBaseRoot } from "./IAutoMovieStagingBaseRoot";

/**
 * A movement of one body from which everything else departs as little as it can.
 *
 * It is played as it stands wherever nothing speaks against it. Where a
 * relation, a goal, a range, the balance or the clearance does not hold on it,
 * only those moments and only the coordinates concerned are solved, and the
 * answer nearest to the base is taken. The played motion is the base plus these
 * corrections, and the report states how far each of them goes.
 *
 * A base has no rank. Every wish is stronger, and the base decides all freedom
 * that they leave. A coordinate that no base names there keeps the value that it had:
 * that of the start of its body, or that at which it came to rest behind the base before.
 * Without any base a staging is solved from its wishes alone, by the same rules.
 *
 * Keys stand at declared moments, so a base inside a cycle repeats with it and
 * stretches with its period. Two bases may follow each other or name different
 * coordinates. Where two name one coordinate at one time and the later one does not
 * take over by `ramp`, the one that stands first in the text counts, and a finding
 * names the other. An addition lies on top of the base before anything is corrected.
 */
export interface IAutoMovieStagingBase extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "base";

  /** The body. */
  readonly body: string;

  /**
   * When it counts. Before its first key it keeps that key's values. A coordinate that
   * still moves at its end comes to rest behind it, as soon as the rig allows.
   */
  readonly during: IAutoMovieStagingBase.IInterval;

  /**
   * Values of coordinates at moments. A coordinate that a key does not name is
   * joined across that key. Keys of different coordinates may be listed in any order.
   * Those of one coordinate follow each other as they are listed, except where their
   * distance in time is stated.
   */
  readonly keys: readonly IAutoMovieStagingKeys.IKey[];

  /**
   * The root link. Absent, a path of the body, its mass or what bears it places
   * the root.
   */
  readonly root?: IAutoMovieStagingBaseRoot;

  /**
   * How time runs between the keys. A keyed pace joins them by cubics. With an eased
   * one whose `passes` is below 1 a coordinate goes through its last key and runs on
   * until that movement is over, at most to the end of `during`.
   */
  readonly pace: IAutoMovieStagingPace;

  /** Id of a symmetry of the rig through which it is read. */
  readonly symmetry?: string;

  /**
   * How long it takes over from the base before it: seconds from its begin, or the
   * moment at which it has done so, such as that of its first key. A moment lies within
   * `during`. If it never comes, the base takes over until its end.
   *
   * Values that the `start` of the body states count as the base before the first one,
   * and so does the whole state from which a staging goes on. A coordinate that `start`
   * does not name begins at the first value of the base.
   *
   * Absent, 0. A value that then differs by more than the tolerance is a finding, with
   * the coordinate, the second and both values. A smaller difference runs out until the
   * next key.
   *
   * @minimum 0
   */
  readonly ramp?: IAutoMovieStagingNumber | IAutoMovieInstantReference;

  /** What a correction of this base may do. Absent, the rig alone decides. */
  readonly correction?: IAutoMovieStagingBaseCorrection;

  /**
   * Optional lowered phase-pose recipe resolved against the actual rig and support frame
   * before laying base curves. Absent for directly authored keyed bases.
   */
  readonly phasePose?: IAutoMovieStagingPhasePose.ILowered;
}

export namespace IAutoMovieStagingBase {
  /** An interval that can begin at an immediate arrival. */
  export interface IInterval extends IAutoMovieStagingInterval {
    /**
     * If the finite ends coincide by name, stated second or exact zero
     * durations, use the interval from the arrival to this end instead.
     * A null replacement end lasts to staging end. Omitted, the original
     * interval applies even when it needs more time.
     */
    readonly atCoincidence?: Pick<IAutoMovieStagingInterval, "to">;
  }
}
