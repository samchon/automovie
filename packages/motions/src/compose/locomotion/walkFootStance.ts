import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFootPivot } from "../../posture/internal/prepareHumanFootPivot";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import type { IHumanFootOffsetBody } from "../../posture/internal/IHumanFootOffsetBody";
import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Prepare a foot in stance on a footprint: heel rocker after its strike, flat,
 * forefoot rocker before its toe-off.
 *
 * In stance a foot rolls on its heel from `STRIKE` toes-up to flat over
 * `HEEL_SHARE` of the stance and, over its last `PUSH_SHARE` (from the heel's
 * rise in terminal stance), on its ball to its push pitch at toe-off
 * (provisional angles inside the ranges of Perry and Burnfield's rockers), the
 * toes extending at the ball by the same angle so they stay flat on the floor.
 * The forefoot rocker starts at rest and ends still turning (`LEAVE`), the rate
 * the swing then carries on from (`walkFoot.prepareSwing`). Both pivots are
 * prepared here, so a read evaluates one minimum-jerk share and one pivot.
 * Parameter body: The foot's fixed body.
 * Parameter side: The foot.
 * Returns: The stance of each footprint, given as follows, whose reader gives
 * the planted foot at each second.
 * Parameter flat: The footprint.
 * Parameter heading: Its fixed heading, degrees.
 * Parameter strike: Its strike, seconds, or `-Infinity` for the opening stance,
 * which stands from the take's start at second 0.
 * Parameter toeOff: Its toe-off, seconds, or `Infinity` for the closing stance.
 * Parameter push: Its toe-off pitch, degrees, negative toes down.
 * Parameter typical: The gait's cruising stance, seconds, from a heel strike to the
 * same foot's toe-off: the length the rockers of an opening or closing
 * stance, which has only one of the two ends, take their shares of.
 * Parameter raised: How far the heel is held off the floor through the stance,
 * degrees about the toes' joint; 0 when absent, a flat foot that lands heel
 * first. A raised foot lands on its ball with no heel rocker and the opening
 * stance rises to it over `RISE` seconds; the closing stance, which bears a
 * body coming to stand, lands heel first as a walking foot does, its rockers
 * a walking stance's (`landing`).
 * Parameter backward: Whether the stance is a backward step's: the forward stance
 * played backward, the foot landing on its ball pitched toes-down and
 * settling flat over the forefoot rocker's share, and leaving rolled toes-up
 * about its heel over the heel rocker's share (provisional: the time reversal
 * backward walking is described as, not read from a measurement of its
 * rockers). False when absent.
 * Parameter landing: The stance a raised gait's closing stance takes its
 * walking rockers' shares of, seconds (`walkFootStance.landing`); `typical`
 * when absent.
 */
export function prepareWalkFootStance(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
): (
  flat: IAutoMovieMotionHumanFoot.IPlacement,
  heading: number,
  strike: number,
  toeOff: number,
  push: number,
  typical: number,
  raised?: number,
  backward?: boolean,
  landing?: number,
) => (t: number) => IAutoMovieMotionHumanWalkFoot.IFoot {
  const heelPoint: Point = prepareHumanFootPoint(body, side, "heel")();
  const mtpPoint: Point = prepareHumanFootPoint(body, side, "mtp")();
  const heelPivot: ReturnType<typeof prepareHumanFootPivot> =
    prepareHumanFootPivot(body, side, "heel");
  const mtpPivot: ReturnType<typeof prepareHumanFootPivot> =
    prepareHumanFootPivot(body, side, "mtp");
  return (
    flat,
    heading,
    strike,
    toeOff,
    push,
    typical,
    raised = 0,
    backward = false,
    landing = typical,
  ) => {
  const struck: boolean = strike > -Infinity;
  const leaves: boolean = toeOff < Infinity;
  const length: number = walkFootStanceSpan(
    strike,
    toeOff,
    typical,
    raised,
    landing,
  );
  const settle: number = WALK_FOOT_STANCE_PUSH_SHARE * length;

  // An opening stance stands from the take's start, its second 0, where the
  // foot is the entry's: no rocker of it begins before then, so a first
  // toe-off sooner than its share of the typical stance rolls the foot over
  // what is left of it.
  const begun: number = struck ? strike : 0;
  const rise: number = leaves
    ? Math.max(begun, toeOff - WALK_FOOT_STANCE_PUSH_SHARE * length)
    : Infinity;
  const settled: number = strike + settle;
  const heelSpan: number = WALK_FOOT_STANCE_HEEL_SHARE * length;
  const heelEnd: number = strike + heelSpan;
  const heelStart: number = Math.max(begun, toeOff - heelSpan);
  const pushSpan: number = toeOff - rise;
  const level: IAutoMovieQuaternion = HumanFootRotation(heading, 0);
  const aboutHeel: ReturnType<typeof heelPivot> = heelPivot(
    heelPoint(flat),
    heading,
  );
  const aboutMtp: ReturnType<typeof mtpPivot> = mtpPivot(
    mtpPoint(flat),
    heading,
  );
  function flatFoot(): IAutoMovieMotionHumanWalkFoot.IFoot {
    return {
      placement: { ankle: flat.ankle, rotation: { ...level } },
      toes: 0,
    };
  }
  if (backward && raised <= 0)
    return (t: number): IAutoMovieMotionHumanWalkFoot.IFoot => {
      // The forward rockers in reverse: down from the ball after the strike,
      // up about the heel before the toe-off.
      if (struck && t < settled) {
        const degrees: number =
          push *
          (1 -
            AutoMovieEngineMotionSampling.minimumJerkShare(
              (t - strike) / settle,
            ));
        return { placement: aboutMtp(degrees), toes: -degrees };
      }
      if (leaves && t >= heelStart) {
        const degrees: number =
          WALK_FOOT_STANCE_STRIKE *
          AutoMovieEngineMotionSampling.minimumJerkShare(
            (t - heelStart) / (toeOff - heelStart),
          );
        return { placement: aboutHeel(degrees), toes: 0 };
      }
      return flatFoot();
    };

  // A closing stance of a gait on the balls of the feet lands as a walking
  // foot does, heel first and rolled flat (the reader below): it bears a body
  // coming to stand, whose extrapolated centre of mass must lie inside the
  // feet's whole base as the foot takes the weight (Hof, Gazendam and Sinke
  // 2005), and a heel still raised would leave that base to the forefoot.
  if (raised > 0 && !(struck && !leaves))
    return (t: number): IAutoMovieMotionHumanWalkFoot.IFoot => {
      // On the ball throughout: the heel's height, eased up from a flat start.
      const held: number =
        raised *
        (struck
          ? 1
          : AutoMovieEngineMotionSampling.minimumJerkShare(
              t / WALK_FOOT_STANCE_RISE,
            )) *
        (leaves ? 1 : 0);
      // From the forefoot rocker's start the pitch goes on one minimum-jerk
      // curve from the held heel to the push, or stays held where the push is
      // shallower, so its rate never jumps where the push takes over.
      const degrees: number =
        t >= rise
          ? -held +
            (Math.min(push, -held) + held) *
              AutoMovieEngineMotionSampling.minimumJerkShare(
                (t - rise) / pushSpan,
              )
          : -held;
      return { placement: aboutMtp(degrees), toes: -degrees };
    };
  return (t: number): IAutoMovieMotionHumanWalkFoot.IFoot => {
    if (struck && t < heelEnd) {
      const degrees: number =
        WALK_FOOT_STANCE_STRIKE *
        (1 -
          AutoMovieEngineMotionSampling.minimumJerkShare(
            (t - strike) / heelSpan,
          ));
      return { placement: aboutHeel(degrees), toes: 0 };
    }
    if (leaves && t >= rise) {
      const u: number = (t - rise) / pushSpan;
      const degrees: number =
        push *
        (AutoMovieEngineMotionSampling.minimumJerkShare(u) -
          WALK_FOOT_STANCE_LEAVE *
            AutoMovieEngineMotionSampling.carriedRate(1, 1 - u));
      return { placement: aboutMtp(degrees), toes: -degrees };
    }
    return flatFoot();
  };
  };
}

/*
 * The stance rockers' angles, shares and rates.
 */

/*
 * The pitch a foot strikes the floor with, degrees toes-up (provisional,
 * inside Perry and Burnfield's heel rocker).
 */
export const WALK_FOOT_STANCE_STRIKE: number = 15;

/*
 * Seconds a walk on the balls of the feet takes to raise the heels from a
 * flat start (provisional); its closing stance lands heel first instead
 * (`landing`).
 */
export const WALK_FOOT_STANCE_RISE: number = 0.3;

/*
 * The rate the forefoot rocker ends with, in push pitches per rocker duration
 * (provisional): the foot is still plantarflexing when the toes leave the
 * floor (Perry and Burnfield), and at 2 the minimum-jerk rise with the
 * engine's `carriedRate` term reversed is exactly `2u³ − u⁴`, monotonic and
 * ending with no acceleration.
 */
export const WALK_FOOT_STANCE_LEAVE: number = 2;

/*
 * The share of a stance its heel rocker takes (provisional; loading response
 * is the first 10 to 12 % of the cycle, Perry and Burnfield).
 */
export const WALK_FOOT_STANCE_HEEL_SHARE: number = 0.12;

/*
 * The share of a stance the forefoot rocker takes, from the heel's rise to
 * toe-off: in Perry's phases the heel rises as terminal stance begins, at 30
 * % of the gait cycle, and the toes leave at 60 %, the end of pre-swing, so
 * the rocker takes `(60 - 30) / 60` of the stance (Perry and Burnfield, Gait
 * Analysis, phases of gait, read through Perry-based terminology summaries).
 */
export const WALK_FOOT_STANCE_PUSH_SHARE: number = (60 - 30) / 60;

/*
 * A walking stride's share in swing, in step periods: 40 % of the cycle, so
 * 0.8 of a step (Perry and Burnfield), the walk's own (`walk.walking`).
 */
export const WALK_FOOT_STANCE_WALKING_SWING: number = 0.8;

/*
 * A fixed foot point's place at a placement.
 */
type Point = (
  foot: IAutoMovieMotionHumanFoot.IPlacement,
) => IAutoMovieVector3;

/*
 * The stance a raised gait's closing stance takes its rockers' shares of: it
 * lands as a walking foot does (`walkFootStance`), so its heel rocker is a
 * walking stance's at the gait's step period, two periods less a walking
 * swing (`WALKING_SWING`). A run's own stance, a quarter to two fifths of its
 * stride, would roll the heel flat in under two hundredths of a second, a
 * slap within one film frame.
 * Parameter period: The gait's step period, seconds.
 * Returns: Seconds.
 */
export function walkFootStanceLanding(period: number): number {
  return (2 - WALK_FOOT_STANCE_WALKING_SWING) * period;
}

/*
 * The length a stance's rockers take their shares of: a stance with both
 * ends its own; an opening or closing one the gait's cruising stance, or, for
 * a raised gait's closing stance, which lands heel first, `landing`.
 * Parameter strike: Its strike, seconds, or `-Infinity` for the opening stance.
 * Parameter toeOff: Its toe-off, seconds, or `Infinity` for the closing stance.
 * Parameter typical: The gait's cruising stance, seconds.
 * Parameter raised: How far the gait holds the heel up, degrees.
 * Parameter landing: A raised gait's closing stance, seconds.
 * Returns: Seconds.
 */
export function walkFootStanceSpan(
  strike: number,
  toeOff: number,
  typical: number,
  raised: number,
  landing: number,
): number {
  const struck: boolean = strike > -Infinity;
  const leaves: boolean = toeOff < Infinity;
  if (struck && leaves) return toeOff - strike;
  return raised > 0 && struck ? landing : typical;
}

/*
 * The seconds inside a stance where its rockers hand over, the knots its
 * pitch is solved at (`walkLocomoteLowering.prepareStances`): the heel
 * rocker's end, where the foot turns about its ball instead of its heel; the
 * forefoot rocker's start; and where an opening raised stance has risen onto
 * its ball. At each the scheduled pitch comes to rest or sets off, so a
 * trajectory through the stance's two ends alone would carry the pitch across a
 * pivot it no longer turns about. A raised stance whose push is shallower
 * than its held heel keeps its pitch from the forefoot rocker's start; that
 * knot then only breaks a constant stretch, so the instants do not depend on
 * the push.
 * Parameter strike: Its strike, seconds, or `-Infinity` for the opening stance.
 * Parameter toeOff: Its toe-off, seconds, or `Infinity` for the closing stance.
 * Parameter typical: The gait's cruising stance, seconds.
 * Parameter raised: How far the heel is held up, degrees; 0 for a flat foot.
 * Parameter backward: Whether the stance is a backward step's.
 * Parameter landing: A raised gait's closing stance, seconds.
 * Returns: The hand-overs strictly inside the stance, in order.
 */
export function walkFootStanceInstants(
  strike: number,
  toeOff: number,
  typical: number,
  raised: number,
  backward: boolean,
  landing: number,
): number[] {
  const struck: boolean = strike > -Infinity;
  const leaves: boolean = toeOff < Infinity;
  const length: number = walkFootStanceSpan(
    strike,
    toeOff,
    typical,
    raised,
    landing,
  );
  const begun: number = struck ? strike : 0;
  const out: number[] = [];
  if (backward && raised <= 0) {
    if (struck) out.push(strike + WALK_FOOT_STANCE_PUSH_SHARE * length);
    if (leaves) out.push(Math.max(begun, toeOff - WALK_FOOT_STANCE_HEEL_SHARE * length));
  } else if (raised > 0 && !(struck && !leaves)) {
    if (!struck) out.push(WALK_FOOT_STANCE_RISE);
    if (leaves) out.push(Math.max(begun, toeOff - WALK_FOOT_STANCE_PUSH_SHARE * length));
  } else {
    if (struck) out.push(strike + WALK_FOOT_STANCE_HEEL_SHARE * length);
    if (leaves) out.push(Math.max(begun, toeOff - WALK_FOOT_STANCE_PUSH_SHARE * length));
  }
  return out
    .filter(
      (time: number): boolean =>
        time > begun && (!leaves || time < toeOff) && Number.isFinite(time),
    )
    .sort((a: number, b: number): number => a - b);
}
