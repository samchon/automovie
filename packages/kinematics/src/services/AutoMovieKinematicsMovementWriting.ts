import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagingDemand,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMovement } from "../internal/leg-solving/IMovement";
import type { IPasses } from "../internal/leg-solving/IPasses";
import type { ITimed } from "../internal/leg-solving/ITimed";
import type { ILooseRun } from "../internal/loose-running/ILooseRun";
import * as measureStrutsModule from "../internal/piece-joining/measureStruts";
import { standPieces } from "../internal/piece-joining/standPieces";
import { writeMovement } from "../internal/piece-joining/writeMovement";

/** Write a movement that was worked out as a motion. */
export namespace AutoMovieKinematicsMovementWriting {
  /**
   * Write a movement as the motion that is played.
   *
   * A loose part has the states of its runs. One that nobody has run keeps its rest shape on its body. A closed
   * loop of joints is open from the second of its run on, or from the begin of its body where it was open there.
   *
   * The motion that is given out has a name, and is written and tested once. Every other one is a draft,
   * which is read once more while the staging is solved.
   *
   * @param movement The movement, in which the roots and joints that moved by themselves are laid already.
   * @param props.name The name of the motion that is given out, or `null` for a draft.
   * @param props.loose What moved by itself, in order of time.
   * @param props.end Second at which it ends. Absent, the end of the staging.
   */
  export function write(
    timed: ITimed,
    movement: Pick<IMovement, "pieces">,
    props: {
      readonly name: string | null;
      readonly loose: readonly Pick<ILooseRun, "loose" | "events" | "opened">[];
      /** Draft-only link identities keyed by the event body array retained through sorting. */
      readonly impactLinks?: Map<Int32Array, readonly [number | null, number | null]>;
      readonly end?: number;
      readonly point?: IAutoMovieStagingDemand.IPoint;
      readonly ties?: readonly (readonly IAutoMovieStagedBody.ITieChange[])[];
    },
  ): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null> {
    return writeMovement(timed, movement, props);
  }

  /**
   * Let every body stand where it begins, for its whole time.
   *
   * Where the frame of a start cannot be read, its place counts in the world, and that is told. A body
   * without a start stands at the origin.
   *
   * @param seconds The second of each moment.
   */
  export function stand(
    passes: Pick<IPasses, "sweepTree" | "placeFrames" | "tell">,
    staging: IAutoMovieResolvedStaging,
    seconds: Float64Array,
  ): readonly IAutoMovieResolvedPieces[] {
    return standPieces(passes, staging, seconds);
  }

  /**
   * Tell how far the ways of ties that cannot be stretched are longer than these ties, between ends
   * that are led.
   *
   * Such ends are played as they are led, because a tie leads nothing. As long as something on its way moves by
   * itself the simulation holds the length, and that time is left out. The way is read at the moments of the
   * staging, at the bends of the movement, in the middle between them and at each picture, and the greatest miss
   * is told. Where these readings show none, the curves of the motion have to prove the time between them.
   * What they leave open is told as undecided, as the way over a loose part or a derived frame always is.
   * A tie that nothing read depends on is not asked.
   *
   * @param movement The movement that is played.
   * @param motion The motion that was written from it. Absent, a draft of it is written once some tie needs a proof.
   */
  export function measureStruts(
    timed: ITimed,
    movement: Pick<IMovement, "pieces" | "masses" | "runs">,
    motion?: IAutoMovieStagedMotion,
  ): readonly IPasses.IFinding[] {
    return measureStrutsModule.measureStruts(timed, movement, motion);
  }
}
