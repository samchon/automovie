import type {
  IAutoMoviePreparationHost,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "./AutoMovieKinematicsClearanceMeasuring";
import type * as DrawnTypes from "../internal/leg-solving/IDrawn";
import type * as LegTypes from "../internal/leg-solving/ILeg";
import type * as LegAskedTypes from "../internal/leg-solving/ILegAsked";
import type * as LegReadTypes from "../internal/leg-solving/ILegRead";
import type * as LegTiesTypes from "../internal/leg-solving/ILegTies";
import type * as LookedTypes from "../internal/leg-solving/ILooked";
import type * as LooksTypes from "../internal/leg-solving/ILooks";
import type * as MovementTypes from "../internal/leg-solving/IMovement";
import type * as OpenedLegTypes from "../internal/leg-solving/IOpenedLeg";
import type * as PassStateTypes from "../internal/leg-solving/IPassState";
import type * as PassesTypes from "../internal/leg-solving/IPasses";
import type * as PlayedTypes from "../internal/leg-solving/IPlayed";
import type * as ReadingNumbersTypes from "../internal/leg-solving/IReadingNumbers";
import type * as RetimedTypes from "../internal/leg-solving/IRetimed";
import type * as TimedTypes from "../internal/leg-solving/ITimed";
import type * as ToldTypes from "../internal/leg-solving/ITold";
import { finishMovement } from "../internal/leg-solving/finishMovement";
import { playMovement } from "../internal/leg-solving/playMovement";
import { playSteps } from "../internal/leg-solving/playSteps";
import { tellWork } from "../internal/leg-solving/tellWork";
import { untestedReport } from "../internal/leg-solving/untestedReport";
import type * as DecisionTypes from "../internal/schedule-setting/IDecision";
import type { IReplay } from "../internal/span-recalling/IReplay";
import { wantedWays } from "../internal/way-playing/wantedWays";

/** Work out the movement of a leg step by step. */
export namespace AutoMovieKinematicsStepPlaying {
  /** A staging whose moments have their seconds, with what follows from these alone. */
  export type ITimed = TimedTypes.ITimed;

  /** The looks, clearances and solved parts of one play of a leg, in declaration order. */
  export interface IHistory {
    readonly looks: ILooks;
    readonly solved: IReplay.IHistory;
    readonly clearances?: ReadonlyMap<string, AutoMovieKinematicsClearanceMeasuring.ILast>;
  }

  /**
   * The services that one compilation calls, bound to its request.
   *
   * Those with a unit are recorded, and the unit names the thing whose answer this is, so
   * that an edit replaces it. The others cost less than a record.
   */
  export type IPasses = PassesTypes.IPasses;

  /** What is not as it was declared, at a place of the staging. */
  export type IFinding = PassesTypes.IPasses.IFinding;

  /**
   * What the rounds before have found.
   *
   * A round makes a new state from the old one and reads no answer of its own, so nothing
   * depends on itself.
   */
  export type IPassState = PassStateTypes.IPassState;

  /** The movement of all bodies as far as it is worked out. */
  export type IMovement = MovementTypes.IMovement;

  /** A time in which the root of one body follows its own curves. */
  export type ILed = MovementTypes.IMovement.ILed;

  /** The movement of a whole staging, with what is to be said about how it came about. */
  export type IPlayed = PlayedTypes.IPlayed;

  /** A staging at new seconds, from which its movement is worked out again. */
  export type IRetimed = RetimedTypes.IRetimed;

  /** A look at a movement with the times at which it was made, from which the next play begins. */
  export type ILooked = LookedTypes.ILooked;

  /** Every look of one play by its place in it, from which a play that differs in little takes what stands. */
  export type ILooks = LooksTypes.ILooks;

  /** A finished motion with everything in it that is not as declared. */
  export type IDrawn = DrawnTypes.IDrawn;

  /**
   * What is decided and known when a leg of a staging begins.
   *
   * A leg is the time from one decided second to the next. Everything here is named by address,
   * because a group that is taken gives the numbers behind it another meaning. The finished curves
   * follow from the seconds of a plan, so `IOpenedLeg` holds them.
   */
  export type ILeg = LegTypes.ILeg;

  /** What is asked of whoever plays one leg. */
  export type ILegAsked = LegAskedTypes.ILegAsked;

  /** One reading of a staging, with what was decided so far. */
  export type ILegRead = LegReadTypes.ILegRead;

  /** What the ties of the rigs remember when a leg begins, for each body that has ties which can change. */
  export type ILegTies = LegTiesTypes.ILegTies;

  /** Where one movement goes on when a leg begins, in the numbers of the plan of that leg. */
  export type IOpenedLeg = OpenedLegTypes.IOpenedLeg;

  /** A finding with the time and the bodies that it speaks of. */
  export type ITold = ToldTypes.ITold;

  /** What the numbers of one reading of a staging are in another one. */
  export type IReadingNumbers = ReadingNumbersTypes.IReadingNumbers;

  /** The end of a leg: a second at which something is decided. */
  export type IDecision = DecisionTypes.IDecision;

  /** One moment at which something is decided. */
  export type IDecisionMoment = DecisionTypes.IDecision.IMoment;

  /** What a moment decides. */
  export type DecisionKind = DecisionTypes.IDecision.Kind;

  /**
   * Work out the movement of all bodies at the seconds that are known.
   *
   * What is stated is laid once for all, and before it the frames that hang on the seconds alone.
   * Behind it the values are found that a statement keeps from a later moment. Then each step finishes
   * its bodies on what the steps before it have finished, so nothing is repeated until two bodies agree.
   * How deep a contact goes into matter that gives way is read once before them, from the weight on it, and
   * is held from then on like a stated number.
   *
   * Within a step the first way of each root that its mass will carry says where the touches
   * rest, and from then on they are held there. The poses at the targets come next. What leaves a
   * contact or comes to one is lifted between them, and what comes too near something is led around it. Then come the masses over the touches, and last the
   * joints that follow both.
   *
   * Before a step sets off, the bodies that a change begins in it get their state from those that end.
   * Then the second of each contact to which it goes is found from the finished movement of its target.
   *
   * When it is played from the begin of a leg on, everything finished stands in front, and each body
   * that begins there goes on from the place and the speed that it has. A step whose bodies all
   * go on needs no work, and neither does one that begins where the leg ends.
   *
   * Behind the bodies of a step run the loose things that wait for them. Where these push a body by more
   * than its balance may miss and its step did not know of it, all steps are played once more with these
   * loads. The better one of both movements stays, and what its bodies did not count is told.
   *
   * A step that asks for other times ends the work at once. The later steps would stand on seconds
   * that no longer hold. The ways between its poses ask first, before its masses, and what its
   * corrected joints need asks after them. A flight asks with the ways, because its fall gives its time.
   *
   * It always gives a movement. A part of the work that finds nothing is told at its body, and the work goes
   * on with the movement as it was before that part. For a non-rolling contact whose samples
   * pass without a continuous proof, the selected movement reports the open time as an
   * undecided warning. Measured violations and missing readings remain separate.
   *
   * @param solve Sets the times for a state, or `null` when the seconds stay as they are, whatever a
   *   movement asks for.
   * @param asked Where a leg goes on and how far it is needed, or `null` for a whole staging.
   * @param before What the play before has seen, at other seconds or with other touches, or `null`. The
   *   answer is the same with it.
   * @param beside What another play has seen at each place, such as the one before an edit. The answer has the
   *   same bits with it. Its bodies and statements need the same numbers.
   */
  export function play(
    declared: ITimed,
    state: IPassState,
    solve: ((state: IPassState) => IAutoMovieStagingResult<ITimed>) | null,
    asked: Pick<ILegAsked, "open" | "ends"> | null = null,
    before: ILooked | null = null,
    beside?: ILooks,
    besideClearances?: ReadonlyMap<string, AutoMovieKinematicsClearanceMeasuring.ILast>,
  ): ReturnType<typeof playSteps> {
    return playSteps(declared, state, solve, asked, before, beside, besideClearances);
  }

  /**
   * Put what is stated and what was solved together as it is played.
   *
   * The joints come first, because a held thing hangs on those of its holder, and what is locked stands
   * at the value to which all of this has led it. Then each
   * root gets its place and its own correction, and the places at a change of holder are made
   * one. Last comes what rolls, because it follows from the finished ways of both sides.
   *
   * What a run of loose things has moved takes the place of all this over its seconds. Its joints lie there
   * before anything hangs on them, and its roots before and behind the seams of the holders, so that who
   * takes a body over meets it where the run has left it. Behind a release the body goes back to its
   * statements from there.
   *
   * It is the one place that lays the additions, between what is stated and what was solved. So who
   * writes a new stated curve has to know of none.
   *
   * It costs what has changed. Each part remembers what it was made from, by the
   * identity of the curves. A body from which nothing is made otherwise keeps its
   * curves, and a root is placed again only where it, what bears it or what it
   * follows moves otherwise in that time.
   *
   * @param movement What is put together, with the parts of an earlier movement in
   *   `made`. They count only at the same staging and seconds.
   */
  export function move(
    timed: ITimed,
    movement: Omit<IMovement, "pieces" | "slips">,
  ): IAutoMovieStagingResult<IMovement> {
    return playMovement(timed, movement);
  }

  /**
   * Tell where each declared way leads its frame in the world.
   *
   * It is the way itself at its seconds, whatever moves the frame, and the same one by which the
   * movement is checked while it is worked out. One in a frame that moves goes with that frame as
   * `movement` has it, within the tolerance of the staging. A path that states the rate of a
   * coordinate leads no frame and is not among them.
   */
  export function ways(
    timed: ITimed,
    movement: Pick<IMovement, "pieces">,
  ): ReturnType<typeof wantedWays> {
    return wantedWays(timed, movement.pieces);
  }

  /**
   * End the movement of some bodies at a second. Every other body keeps its whole one.
   *
   * Each layer is cut by itself and no value changes, so what is played up to there has the same
   * bits. What the additions lay is not touched, because it is made anew from their laws, which
   * have one value on both sides of the cut.
   */
  export function finish(
    movement: IMovement,
    bodies: ReadonlySet<number>,
    second: number,
  ): IMovement {
    return finishMovement(movement, bodies, second);
  }

  /**
   * A report that says of every statement that nobody looked at it.
   */
  export function untested(
    staging: IAutoMovieResolvedStaging,
    motion: IAutoMovieStagedMotion,
  ): IAutoMovieStagingReport {
    return untestedReport(staging, motion);
  }

  /**
   * Do a part of the work on a staging, and tell an injected host listener when the part begins and when
   * it has ended. Without an injected listener nothing is told, no ambient global is read, and the work is the same.
   *
   * @param part Name of the part.
   * @param address The statement that it is for, or `null` when it serves several.
   * @param host Explicit progress host injected by the caller. Defaults to an empty host.
   */
  export function tell<Value>(
    staging: string,
    part: string,
    address: IAutoMovieStagingAddress | null,
    work: () => Value,
    host: Pick<IAutoMoviePreparationHost, "__automovieMotionProgress"> = {},
  ): Value {
    return tellWork(staging, part, address, work, host);
  }
}
