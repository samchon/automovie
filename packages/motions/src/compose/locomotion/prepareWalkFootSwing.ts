import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import type { IHumanFootHeadingPitch } from "../../posture/internal/IHumanFootHeadingPitch";
import { humanFootHeadingPitch } from "../../posture/internal/humanFootHeadingPitch";
import { humanFootRoll } from "../../posture/internal/humanFootRoll";
import { prepareHumanArticulatedFootHeight } from "../../posture/internal/prepareHumanArticulatedFootHeight";
import { prepareHumanFootHeight } from "../../posture/internal/prepareHumanFootHeight";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import type { IWalkFootEnd } from "./IWalkFootEnd";
import type { IWalkFootSwing } from "../../internal/walk-foot-contacts/IWalkFootSwing";
import { type IWalkFootTakeoffDeparture } from "../../internal/walk-foot-contacts/IWalkFootTakeoffDeparture";
import { WALK_FOOT_CLEARANCE } from "../../internal/walk-foot-contacts/WALK_FOOT_CLEARANCE";
import { WALK_FOOT_LEVEL } from "../../internal/walk-foot-contacts/WALK_FOOT_LEVEL";
import { WALK_FOOT_STIFF } from "../../internal/walk-foot-contacts/WALK_FOOT_STIFF";
import { prepareWalkFootTakeoff } from "../../internal/walk-foot-contacts/prepareWalkFootTakeoff";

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
  const headingDelta: number = AutoMovieEngineMath.wrapDegrees(
    toAngles.heading - leaving,
  );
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
      heelImpact && u > 0.5 ? 1 - (2 * u - 1) ** 2 : Math.sin(Math.PI * u) ** 2;

    // A leg kept straight cannot carry its heel's rise through the swing: its foot is down at its landing height and pitch by `LEVEL` of the swing, and is lifted by `STIFF` of the gait's lift.
    const level: number = stiff ? share(Math.min(1, u / WALK_FOOT_LEVEL)) : s;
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
