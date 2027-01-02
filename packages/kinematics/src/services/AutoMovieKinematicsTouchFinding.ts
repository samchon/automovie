import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type * as iFoundTouch from "../internal/contact-resting/IFoundTouch";
import { TOUCHES_OF_BODY } from "../internal/contact-resting/TOUCHES_OF_BODY";
import { countTouches } from "../internal/contact-resting/countTouches";
import { findTouches } from "../internal/contact-resting/findTouches";
import { keepTouches } from "../internal/contact-resting/keepTouches";
import { layTouches } from "../internal/contact-resting/layTouches";
import { withoutTouches } from "../internal/contact-resting/withoutTouches";
import type { ILeg } from "../internal/leg-solving/ILeg";
import type { ILegRead } from "../internal/leg-solving/ILegRead";
import type { IPassState } from "../internal/leg-solving/IPassState";
import type { IPasses } from "../internal/leg-solving/IPasses";
import type { ITimed } from "../internal/leg-solving/ITimed";
import type { AutoMovieKinematicsClearanceMeasuring } from "./AutoMovieKinematicsClearanceMeasuring";

/** Find touches that nobody declared, and lay them into a staging. */
export namespace AutoMovieKinematicsTouchFinding {
  /** A touch that a played movement has shown, in names that hold in every reading of its staging. */
  export type IFoundTouch = iFoundTouch.IFoundTouch;

  /**
   * Find the touches of bodies that a played movement shows and that nothing foresaw.
   *
   * Two bodies that a law lets touch meet where their ways cross, or where a goal brings one to the
   * other. What they do from then on changes everything behind it, so the movement is played again with
   * the touch. For the same reason each body gets one new touch in a round, the earliest, and what its
   * bodies touch behind that is found anew.
   *
   * Each touch gets one round. When the movement of that round does not come to it any more, or comes to
   * it elsewhere, it stays where it was laid and is told. Whatever lies behind it is played with it, so
   * that is still found.
   *
   * Solid bodies touch only with a speed. Without one they lie on each other, and who bears whom is a
   * matter of relations. Two that stick need no speed, also when they touch from the begin on.
   *
   * A pair that a relation joins is not looked at, and neither is one of which a run of loose things
   * moves a side. That run has met it.
   *
   * @param timed The staging that was played.
   * @param props.pieces Its movement.
   * @param props.measured The distances that were measured in it.
   * @param props.touches The touches with which it was played.
   * @param props.counts The rounds that were done, by `touchKey` for those of touches.
   * @param props.begin The second at which its leg begins. What lies before that is finished.
   * @param props.ends Tells for each body the second up to which its movement is played.
   * @param props.write Writes the movement, or gives `null` when that fails.
   * @param props.exhausted Report what remains without preparing another round.
   */
  export function find(timed: ITimed, props: {
    readonly pieces: readonly IAutoMovieResolvedPieces[];
    readonly measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[];
    readonly touches: readonly IFoundTouch[];
    readonly counts: ReadonlyMap<string, number>;
    readonly begin: number;
    readonly ends: () => Float64Array;
    readonly write: () => IAutoMovieStagedMotion | null;
    /** Loose link identities collected by the draft writer, when available. */
    readonly impactLinks?: ReadonlyMap<Int32Array, readonly [number | null, number | null]>;
    readonly exhausted?: boolean;
  }): ReturnType<typeof findTouches> {
    return findTouches(timed, props);
  }

  /**
   * Write the touches that were found into the reading of a staging, before its seconds are set.
   *
   * A touch that has happened before the leg has passed with its second, like every moment before it.
   *
   * @returns Without touches the same reading.
   */
  export function lay(props: ILegRead & {
    readonly passes: Pick<IPasses, "findReads">;
    readonly leg: ILeg;
    readonly touches: readonly IFoundTouch[];
  }): ReturnType<typeof layTouches> {
    return layTouches(props);
  }

  /**
   * Leave out the touches that a movement at other seconds has to show anew.
   *
   * Up to the first moment that has moved, everything is as it was. A touch behind it that hangs on no
   * moment can lie elsewhere now, and so can the second at which a pull parts two bodies.
   *
   * @param props.before The seconds of the moments at which the touches were found.
   * @param props.after The seconds of now. Those behind the first `count` ones belong to touches.
   * @param props.tolerance Seconds by which a moment may move.
   * @returns The same list when nothing goes.
   */
  export function keep(props: {
    readonly touches: readonly IFoundTouch[];
    readonly before: Float64Array;
    readonly after: Float64Array;
    readonly count: number;
    readonly tolerance: number;
  }): readonly IFoundTouch[] {
    return keepTouches(props);
  }

  /**
   * Count one round for each touch, or give it back to one that is found anew.
   *
   * A touch of a leg before had its round there, so nothing falls below zero for it.
   */
  export function count(
    counts: ReadonlyMap<string, number>,
    touches: readonly Pick<IFoundTouch, "meeting" | "a" | "b">[],
    by: 1 | -1,
  ): ReadonlyMap<string, number> {
    return countTouches(counts, touches, by);
  }

  /**
   * What the rounds have found, without what speaks of the statements and the moments that touches
   * have added.
   *
   * Other touches give these numbers another meaning. What is missing then is found again. The rounds
   * stay counted, so changing touches never give them more.
   *
   * @param staging The reading without touches.
   */
  export function drop(
    state: IPassState,
    staging: Pick<IAutoMovieResolvedStaging, "moments" | "statements">,
  ): IPassState {
    return withoutTouches(state, staging);
  }

  /**
   * Each body contributes this many rounds to the shared contact search. At exhaustion
   * the last movement stands with findings for unresolved contacts and releases.
   */
  export const ROUNDS_OF_BODY: number = TOUCHES_OF_BODY;
}
