import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { trajectoryHumanLegs } from "../../compose/internal/trajectoryHumanLegs";
import { prepareSitHandMeet } from "./sitHandMeet";
import type { TrajectoryHumanLegsSeeded } from "../../compose/internal/TrajectoryHumanLegsSeeded";

/*
 * Prepare a sit's legs, planned once over it (`trajectoryHumanLegs`: every reader of its
 * posture places them at this trajectory, `IAutoMovieHumanLimbGoal.seed`, so the
 * thighs the hands are laid on are the thighs shown), and when each hand leaves
 * its hanging rest and when it rests, and how far it is on the way at a second.
 * A hand with an armrest is brought onto it from `reaching` of the descent to
 * seat contact. A hand with none hangs while the thighs come up under it and is
 * laid on its thigh from contact to seated; a hanging hand its rising thigh
 * meets before the seat takes the body (`sitHandMeet`, the body's own geometry)
 * lands on the thigh as the thigh comes up instead: its rest opens at that
 * instant, reached over the law's own reach time (seated less contact). The
 * trajectory and the meeting instants are read once, here, at plan time.
 * Parameter props: The sit's timing, its lowering, its armrests and the entry.
 * Returns: The legs' stamp and each hand's span and progress.
 */
export function prepareSitHandSpans(
  props: sitHandSpans.IProps,
): sitHandSpans.ISpans {
  const { contact, descent, duration }: sitHandSpans.IProps = props;
  const hands: readonly IBraced[] = SIDES.map(
    (side: AutoMovieHumanSide): IBraced => ({
      side,
      braced: props.armrest(side),
    }),
  );
  const legs: TrajectoryHumanLegsSeeded = trajectoryHumanLegs({
    body: props.body,
    posture: props.lowered,
    span: { start: 0, end: duration },
    instants: [contact, descent],
    entry: props.entry,
  });
  const meets: Partial<Record<AutoMovieHumanSide, number>> =
    prepareSitHandMeet({
      body: props.body,
      entry: props.entry,
      sides: hands
        .filter(({ braced }: IBraced): boolean => !braced)
        .map(({ side }: IBraced): AutoMovieHumanSide => side),
      end: contact,
    })(
      (t: number): IAutoMovieMotionHumanPosture => legs(props.lowered(t), t),
    );
  function prepareHand({ side, braced }: IBraced): sitHandSpans.IHand {
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = spanOf(
      braced,
      meets[side],
    );
    return { span, progress: sitHandSpans.prepareProgress(span) };
  }
  function spanOf(
    braced: boolean,
    meet: number | undefined,
  ): IAutoMovieMotionHumanArmPlanned.ISpan {
    if (braced)
      return {
        start: props.reaching * descent,
        ready: contact,
        relax: duration,
        end: duration,
      };
    return meet !== undefined && meet < contact
      ? {
          start: Math.max(0, meet - (descent - contact)),
          ready: meet,
          relax: duration,
          end: duration,
        }
      : { start: contact, ready: descent, relax: duration, end: duration };
  }
  const [left, right] = hands as [IBraced, IBraced];
  return { legs, left: prepareHand(left), right: prepareHand(right) };
}

/*
 * One hand and whether it has an armrest.
 */
interface IBraced {
  side: AutoMovieHumanSide;
  braced: boolean;
}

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

/*
 * The two hands, in the order their spans are read.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
