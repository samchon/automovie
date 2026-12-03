import { AutoMovieEngineVector3, AutoMovieEngineMotionSampling, AutoMovieEngineMath } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareWalkFootTakeoff,
  type IWalkFootTakeoffDeparture,
} from "./walkFootTakeoff";
import { prepareHumanFootHeight } from "../../posture/internal/prepareHumanFootHeight";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareHumanArticulatedFootHeight } from "../../posture/internal/prepareHumanArticulatedFootHeight";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { humanFootRoll } from "../../posture/internal/humanFootRoll";
import { humanFootHeadingPitch } from "../../posture/internal/humanFootHeadingPitch";
import type { IHumanFootHeadingPitch } from "../../posture/internal/IHumanFootHeadingPitch";

/*
 * One foot of a stepping gait at an instant: the rockers of its stance on a
 * footprint (`walkFootStance`) and its swing between two reached stances.
 *
 * In swing the ankle leaves the placement and the velocity its stance ended
 * with and arrives at rest on the placement its next stance begins with, on a
 * quintic Hermite curve (the minimum-jerk profile of Flash and Hogan 1985 plus
 * the engine's `carriedRate` term for the initial velocity), lifted at
 * mid-swing on a raised-cosine bump, `sin²(π u)`, whose slope is zero at both
 * ends, so the lift adds no velocity at toe-off and the foot meets the floor at
 * rest (the heel's vertical velocity at contact is near zero, Winter 1992), and
 * raised further wherever the toe or heel would come nearer the floor than the
 * lift itself, up to `CLEARANCE`, or within `CLEARANCE` of it at mid-swing. The
 * travel, the turn and the descent of the placements end early, at the share of
 * the swing where the lift has fallen to the contact height of the floor
 * (`HUMAN_FOOT_BEARING`, half the minimum toe clearance):
 * in terminal swing the foot comes to rest over its landing and only then sets
 * down, the heel's horizontal velocity falling through terminal swing as it
 * descends (Winter 1992), so no sole is on the floor while it still travels.
 * The toes relax over the first half and take the landing's flexion over the
 * second. At ordinary walking toe-off, the lowest sole point keeps its
 * horizontal anchor while the foot lifts to the contact height. The original
 * swing path resumes smoothly over the same interval length, following the
 * local placement correction of Kovar, Schreiner and Gleicher (2002).
 */

/*
 * What a stance ends or begins with, which a swing joins.
 */
export interface IWalkFootEnd {
  /*
   * The ankle, world metres.
   */
  ankle: IAutoMovieVector3;

  /*
   * The foot's world rotation.
   */
  rotation: IAutoMovieQuaternion;

  /*
   * The toes' flexion, degrees.
   */
  toes: number;
}

/*
 * The fixed inputs of a swing between the stance it left and the stance it
 * lands in.
 */
export interface IWalkFootSwing {
  /*
   * The stance's end the foot leaves.
   */
  from: IWalkFootEnd;

  /*
   * The ankle's velocity as it leaves, world metres per second.
   */
  velocity: IAutoMovieVector3;

  /*
   * The rates its pitch and its toes leave with, degrees per second, carried
   * over the first half of the swing by the engine's `carriedRate`; none when
   * absent.
   */
  rates?: ISwingRates;

  /*
   * The stance's start the foot lands on.
   */
  to: IWalkFootEnd;

  /*
   * The second the swing ends at, from its start.
   */
  end: number;

  /*
   * The mid-swing lift, hip heights.
   */
  lift: number;

  /*
   * The least clearance of the toe and heel at mid-swing, metres; `CLEARANCE`
   * when absent.
   */
  clearance?: number;

  /** Vertical clearance of the sole from its terrain while preparing a swing. */
  clearanceAt?: (foot: IAutoMovieMotionHumanFoot.IPlacement, toes: number) => number;

  /*
   * How far the ankle bows out horizontally at the middle of its travel,
   * world metres, on the lift's raised-cosine profile over the travel's
   * progress: a swing passing a stance foot on a curve keeps its width
   * (`walkSwing`); none when absent.
   */
  bow?: IAutoMovieVector3;

  /*
   * Whether the leg is kept straight (`STIFF`, `LEVEL`); false when absent.
   */
  stiff?: boolean;

  /*
   * Whether horizontal travel ends before touchdown. An explicitly settling
   * heel-first swing retains a downward impact speed, unless impact is
   * false.
   */
  settles?: boolean;

  /*
   * Whether a settling heel-first swing strikes with the walking heel's
   * finite impact speed (Baines, Schwab and van Soest 2018); true when
   * absent. A running swing's lift is five times a walk's, and the same
   * quadratic descent from its apex would drive the heel into the floor at
   * some 3 m/s, so a run's closing swing sets down at rest instead.
   */
  impact?: boolean;
}

/*
 * The share of a gait's swing lift a leg kept straight is given: with no knee
 * to fold, its foot clears the floor by little (provisional; the hip hike and
 * the outward arc that real stiff-knee walkers add are not modelled).
 */
export const WALK_FOOT_STIFF: number = 0.3;

/*
 * The share of its swing by which a straight leg's foot is down at its
 * landing height and pitch (provisional): a knee that does not fold cannot
 * hold the heel's rise of toe-off over the floor, so the ankle dorsiflexes
 * and the foot passes low under the hip.
 */
export const WALK_FOOT_LEVEL: number = 0.4;

/*
 * The steepest toe-off pitch of a leg kept straight, degrees toes-down
 * (provisional): the foot leaves nearly flat, where a folding knee lets it
 * leave at about 55.
 */
export const WALK_FOOT_STIFF_PUSH: number = 15;

/*
 * The least clearance of a swinging foot's toe and heel at mid-swing, metres:
 * the mean minimum toe clearance of level walking, 15.0 mm (SD 4.0 mm, 121
 * adults of 20 to 79 years on a treadmill; 15.1 +- 0.5 mm SEM for the 41 aged
 * 20 to 39), the second metatarsal head's lowest height in swing over its
 * height in stance (Killeen et al. 2017, Sci Rep 7:1922, read in its PMC full
 * text, PMC5432520). Winter 1992's 1.29 cm (Phys Ther 72:45) agrees; only its
 * abstract was reachable.
 */
export const WALK_FOOT_CLEARANCE: number = 0.015;

interface ISwingRates { pitch: number; toes: number }

/*
 * Prepare a swing whose body, endpoint stances and initial rates are fixed.
 * The returned reader accepts its ratio in any order and owns no sample
 * cache.
 * Parameter body: The body whose hip height scales the authored lift.
 * Parameter side: The swinging foot.
 * Parameter props: The swing's fixed inputs.
 * Returns: The swinging foot at each ratio of the swing.
 */
export function prepareWalkFootSwing(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  props: IWalkFootSwing,
): (ratio: number) => IAutoMovieMotionHumanWalkFoot.IFoot {
  const stiff: boolean = props.stiff === true;

  // Terminal swing: the travel ends where the lift, `sin²(π u)` of its
  // height, has fallen to the floor's contact height, and the foot then
  // sets down at rest over its landing.
  const height: number =
    (stiff ? WALK_FOOT_STIFF : 1) * props.lift * body.measure.hipHeight;
  const settle: number =
    props.settles === false ||
    height <= HUMAN_FOOT_BEARING
      ? 0
      : Math.asin(
          Math.sqrt(HUMAN_FOOT_BEARING / height),
        ) / Math.PI;
  const fromAngles: IHumanFootHeadingPitch =
    humanFootHeadingPitch(props.from.rotation);
  const toAngles: IHumanFootHeadingPitch =
    humanFootHeadingPitch(props.to.rotation);
  const leaving: number = fromAngles.heading;
  const headingDelta: number = AutoMovieEngineMath.wrapDegrees(toAngles.heading - leaving);
  const left: number = fromAngles.pitch;
  const pitchDelta: number = toAngles.pitch - left;
  const rolled: number = humanFootRoll(props.from.rotation);
  const rollDelta: number = humanFootRoll(props.to.rotation) - rolled;
  const lowAt: NonNullable<IWalkFootSwing["clearanceAt"]> =
    props.clearanceAt ?? prepareLevelClearance(body, side);
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    props.to.ankle,
    props.from.ankle,
  );
  // A heel-first walking touchdown accepts a finite normal impact velocity
  // (Baines, Schwab and van Soest 2018, doi:10.1371/journal.pone.0197428). From the swing apex the
  // lowest-degree descent matching its height and zero rate is quadratic.
  // Its inverse gives the terminal share below the contact height.
  const heelImpact: boolean =
    props.settles === true &&
    props.impact !== false &&
    toAngles.pitch > 0 &&
    !stiff;
  const landing: number =
    heelImpact && settle > 0
      ? (1 -
          Math.sqrt(1 - HUMAN_FOOT_BEARING / height)) /
        2
      : settle;
  const { end }: IWalkFootSwing = props;
  const carriedTime: number = (1 - landing) * end;
  const turnTime: number = (stiff ? WALK_FOOT_LEVEL : 0.5) * end;
  const levelTime: number = WALK_FOOT_LEVEL * end;
  const departure: IWalkFootTakeoffDeparture | undefined =
    settle > 0 ? prepareWalkFootTakeoff(body, side)(props.from) : undefined;
  const sole: ReturnType<typeof prepareHumanFootPoint> | undefined =
    departure === undefined
      ? undefined
      : prepareHumanFootPoint(body, side, departure.socket);
  const { ankle: a, toes: fromToes }: IWalkFootEnd = props.from;
  const { toes: toToes }: IWalkFootEnd = props.to;
  const velocity: IAutoMovieVector3 = props.velocity;
  const bowX: number = props.bow?.x ?? 0;
  const bowZ: number = props.bow?.z ?? 0;
  const toesRate: number = props.rates?.toes ?? 0;
  const pitchRate: number = props.rates?.pitch ?? 0;
  const least: number = props.clearance ?? WALK_FOOT_CLEARANCE;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const carriedRate: (t: number) => number =
    AutoMovieEngineMotionSampling.prepareCarriedRate(carriedTime);
  const levelRate: (t: number) => number =
    AutoMovieEngineMotionSampling.prepareCarriedRate(levelTime);
  const turnRate: (t: number) => number =
    AutoMovieEngineMotionSampling.prepareCarriedRate(turnTime);
  return (ratio: number): IAutoMovieMotionHumanWalkFoot.IFoot => {
    const u: number = Math.min(1, Math.max(0, ratio));
    const travel: number = Math.min(1, u / (1 - landing));
    const s: number = share(travel);
    const carried: number = carriedRate(travel * carriedTime);
    const bump: number =
      heelImpact && u > 0.5
        ? 1 - (2 * u - 1) ** 2
        : Math.sin(Math.PI * u) ** 2;

    // A leg kept straight cannot carry its heel's rise through the swing: its foot is down at its landing height and pitch by `LEVEL` of the swing, and is lifted by `STIFF` of the gait's lift.
    const level: number = stiff
      ? share(Math.min(1, u / WALK_FOOT_LEVEL))
      : s;
    const rising: number = stiff ? levelRate(u * end) : carried;
    const bowed: number = Math.sin(Math.PI * s) ** 2;
    const ankle: IAutoMovieVector3 = {
      x:
        a.x +
        delta.x * s +
        velocity.x * carried +
        bowX * bowed,
      y: a.y + delta.y * level + velocity.y * rising + height * bump,
      z:
        a.z +
        delta.z * s +
        velocity.z * carried +
        bowZ * bowed,
    };
    const heading: number = leaving + headingDelta * s;
    const turning: number = turnRate(u * end);
    const toes: number =
      fromToes * (1 - share(Math.min(1, 2 * u))) +
      toToes * share(Math.max(0, 2 * u - 1)) +
      toesRate * turning;

    // A foot that leaves or lands on its edge rolls between the two as its
    // pitch does.
    const placement: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle,
      rotation: HumanFootRotation(
        heading,
        left + pitchDelta * level + pitchRate * turning,
        rolled + rollDelta * level,
      ),
    };
    const low: number = lowAt(placement, toes);

    // The sole rises at least with the lift until the least clearance
    // takes over, then keeps that clearance through mid-swing: the toe,
    // which the pitch and the relaxing toes turn down after toe-off, stays
    // over the floor's contact height from the share the travel is
    // released at (`settle`, where the lift reaches that height), so no
    // sole is on the floor while it travels.
    const clearance: number = Math.max(
      least * bump,
      Math.min(height * bump, least),
    );
    if (low < clearance) ankle.y += clearance - low;
    if (
      departure !== undefined &&
      sole !== undefined &&
      u < settle + settle
    ) {
      const point: IAutoMovieVector3 = sole(toes)(placement);
      const released: number = share(Math.max(0, (u - settle) / settle));
      ankle.x += (departure.point.x - point.x) * (1 - released);
      ankle.z += (departure.point.z - point.z) * (1 - released);
    }
    return { placement, toes };
  };
}

function prepareLevelClearance(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): NonNullable<IWalkFootSwing["clearanceAt"]> {
  const heel: ReturnType<typeof prepareHumanFootHeight> =
    prepareHumanFootHeight(body, side, "heel");
  const toe: ReturnType<typeof prepareHumanArticulatedFootHeight> =
    prepareHumanArticulatedFootHeight(body, side, "toe");
  return (foot, toes): number => Math.min(toe(toes)(foot), heel(foot));
}
