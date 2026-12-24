import type { IAutoMovieMotionHumanGymMachine } from "../templates/activity/IAutoMovieMotionHumanGymMachine";
import type { IAutoMovieMotionHumanConditioning } from "../templates/interaction/IAutoMovieMotionHumanConditioning";
import type { IAutoMovieMotionHumanFloorStretch } from "../templates/locomotion/IAutoMovieMotionHumanFloorStretch";
import type { IAutoMovieMotionHumanRun } from "../templates/locomotion/IAutoMovieMotionHumanRun";
import type { IAutoMovieMotionHumanStand } from "../templates/locomotion/IAutoMovieMotionHumanStand";

/**
 * Open parameters of the sportWorkout lexicon family, keyed by each runtime
 * export name.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconSportWorkoutParams {
  /** The A-skip in place: the knees driven up in turn. */
  aSkip: IAutoMovieMotionHumanConditioning.ISkip;

  /** Strides: a run at an easy fast pace to the place the composition gives. */
  strides: Omit<IAutoMovieMotionHumanRun.IParams, "pace">;

  /** The mountain pose of yoga: standing still ten seconds (provisional). */
  mountainPose: Omit<IAutoMovieMotionHumanStand.IParams, "hold">;

  /** Skip a rope for a specified cadence and count. */
  jumpRope: IAutoMovieMotionHumanConditioning.IRope;

  /** A hands-down, chest-down burpee ending in a jump. */
  burpee: IAutoMovieMotionHumanConditioning.IBurpee;
  /** A supported, loaded bench press. */
  benchPress: IAutoMovieMotionHumanGymMachine.IBenchPress;
  /** A seated rowing ergometer stroke. */
  rowing: IAutoMovieMotionHumanGymMachine.IRowing;
  /** A revolution of the exercise bike's crank. */
  cycling: IAutoMovieMotionHumanGymMachine.ICycling;
  /** A forward fold in long sitting. */
  seatedFold: IAutoMovieMotionHumanFloorStretch.IFold;
  /** A seated fold with the other knee bent out. */
  hurdlerStretch: IAutoMovieMotionHumanFloorStretch.IHurdler;
  /** A supine contract-relax stretch. */
  pnfHamstring: IAutoMovieMotionHumanFloorStretch.IPnf;
}
