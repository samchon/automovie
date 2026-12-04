import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import type { TrajectoryHumanLegsSeeded } from "../../internal/rider-placement/mount-transfers/TrajectoryHumanLegsSeeded";

/*
 * The companion types of a sit's legs and hands' spans (`prepareSitHandSpans`).
 */
export namespace sitHandSpans {
  /*
   * Prepare a hand's reach, which reads its progress. A hand that already meets
   * its support at departure is resting from that second onward.
   * Parameter span: The start of the reach and the time the hand is in place.
   * Returns: The completed share of the reach by the time since the sit starts.
   */
  export function prepareProgress(
    span: Pick<IAutoMovieMotionHumanArmPlanned.ISpan, "start" | "ready">,
  ): (t: number) => number {
    const { start, ready } = span;
    if (ready === start) return (t: number): number => (t < ready ? 0 : 1);
    const duration: number = ready - start;
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (t: number): number => share((t - start) / duration);
  }

  /*
   * What a sit's legs and hands are prepared from.
   */
  export interface IProps {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The sit's posture at a second since its start, its legs, root and trunk
     * as it lowers them, before its legs' trajectory; its arms are not read.
     */
    lowered(t: number): IAutoMovieMotionHumanPosture;

    /*
     * The displayed pose the sit is entered with, whose arms hang.
     */
    entry: IAutoMoviePose;

    /*
     * Whether a hand has an armrest.
     */
    armrest(side: AutoMovieHumanSide): boolean;

    /*
     * The seat's contact, seconds since the sit's start.
     */
    contact: number;

    /*
     * The second the body is seated.
     */
    descent: number;

    /*
     * The sit's length, seconds.
     */
    duration: number;

    /*
     * The share of the descent a hand bound for an armrest leaves its hang at,
     * the law's own.
     */
    reaching: number;
  }

  /*
   * The legs' stamp, and each hand's span and its progress along it.
   */
  export interface ISpans {
    /*
     * A posture's leg goals stamped with the legs' trajectory there.
     */
    legs: TrajectoryHumanLegsSeeded;

    /*
     * The left hand.
     */
    left: IHand;

    /*
     * The right hand.
     */
    right: IHand;
  }

  /*
   * One hand's span and its progress along it.
   */
  export interface IHand {
    /*
     * When the hand leaves its hanging rest and when it rests.
     */
    span: IAutoMovieMotionHumanArmPlanned.ISpan;

    /*
     * How far the hand is from hanging to resting, at a time.
     */
    progress: (t: number) => number;
  }
}
