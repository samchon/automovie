import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import type { IHumanWalkFootKey } from "./IHumanWalkFootKey";
import type { IHumanWalkPlan } from "./IHumanWalkPlan";
import type { IHumanWalkStep } from "./IHumanWalkStep";
import type { IHumanWalkPrint } from "./IHumanWalkPrint";

/*
 * One foot's keys over a walk: each stance on the three rockers, heel, ankle
 * and ball, with the point it turns about fixed on the ground, and each swing
 * lifted between its two stances (Perry and Burnfield, normal gait kinematics).
 *
 * A foot strikes on its heel with the toes 20 degrees up, lies flat from 10 %
 * to 40 % of the stride, has its heel 20 degrees up as the other foot strikes
 * at 50 % and leaves at 60 % with it 45 degrees up. The first foot leaves and
 * the closing one lands flat. Seconds count from the first foot's leaving.
 */
export function prepareKeyHumanWalkFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (plan: IHumanWalkPlan) => IHumanWalkFootKey[] {
  const onBall: ReturnType<typeof prepareRocked> = prepareRocked(
    prepareHumanFootOffset(body, side, "ball")(),
  );
  const onHeel: ReturnType<typeof prepareRocked> = prepareRocked(
    prepareHumanFootOffset(body, side, "heel")(),
  );
  const rising: ReturnType<typeof onBall> = onBall(RISING);
  const leaving: ReturnType<typeof onBall> = onBall(LEAVING);
  const striking: ReturnType<typeof onHeel> = onHeel(-STRIKING);
  const swung: ReturnType<typeof prepareSwung> = prepareSwung(body);
  return (plan: IHumanWalkPlan): IHumanWalkFootKey[] => {
  // The feet alternate from the one that leads.
  const leads: boolean = plan.entered[0].side === side;
  const own: readonly IHumanWalkStep[] = plan.steps.filter(
    (_: IHumanWalkStep, i: number): boolean => (i % 2 === 0) === leads,
  );
  const first: IHumanWalkPrint = leads ? plan.entered[0] : plan.entered[1];
  return [
    { ...flat(first, 0) },
    ...own.flatMap(
      (step: IHumanWalkStep, i: number): IHumanWalkFootKey[] => {
        const from: IHumanWalkPrint = own[i - 1] ?? first;
        const closing: boolean = step === plan.steps[plan.steps.length - 1];
        const last: boolean = i === own.length - 1;
        return [
          ...(step.lifts === 0
            ? []
            : [
                flat(from, step.lifts - 0.4 * plan.period),
                rising(from, step.lifts - 0.2 * plan.period),
                leaving(from, step.lifts),
              ]),
          swung(from, step),
          ...(closing
            ? [flat(step, step.lands)]
            : [
                striking(step, step.lands),
                flat(step, step.lands + 0.2 * plan.period),
              ]),
          ...(last && !closing ? [flat(step, plan.end)] : []),
        ];
      },
    ),
  ].filter(
    (
      key: IHumanWalkFootKey,
      i: number,
      keys: readonly IHumanWalkFootKey[],
    ): boolean => i === 0 || key.time > keys[i - 1]!.time,
  );
  };
}

/*
 * The foot flat on its print, at rest.
 */
function flat(print: IHumanWalkPrint, time: number): IHumanWalkFootKey {
  return {
    type: "stop",
    time,
    ankle: print.ankle,
    rotation: turned(print.yaw, 0),
    toes: 0,
  };
}

/*
 * The foot pitched about a point of it, which stays where the flat foot put it;
 * the toes keep the ground as the heel rises.
 */
function prepareRocked(
  offset: IAutoMovieVector3,
): (
  pitch: number,
) => (print: IHumanWalkPrint, time: number) => IHumanWalkFootKey {
  return (pitch: number) => {
    const toes: number = Math.max(0, pitch);
    return (print, time) => {
      const rotation: IAutoMovieQuaternion = turned(print.yaw, pitch);
      return {
        type: "pass",
        time,
        ankle: AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.add(
            print.ankle,
            AutoMovieEngineQuaternion.rotateVector(
              turned(print.yaw, 0),
              offset,
            ),
          ),
          AutoMovieEngineQuaternion.rotateVector(rotation, offset),
        ),
        rotation,
        toes,
      };
    };
  };
}

/*
 * The foot at the middle of its swing, between its two prints and lifted.
 */
function prepareSwung(
  body: IAutoMovieMotionHumanBody,
): (from: IHumanWalkPrint, to: IHumanWalkStep) => IHumanWalkFootKey {
  const lift: IAutoMovieVector3 = {
    x: 0,
    y: LIFT * body.measure.hipHeight,
    z: 0,
  };
  return (from, to) => ({
    type: "pass",
    time: (to.lifts + to.lands) / 2,
    ankle: AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(from.ankle, to.ankle),
        0.5,
      ),
      lift,
    ),
    rotation: AutoMovieEngineQuaternion.prepareSlerp(
      turned(from.yaw, CLEARING),
      turned(to.yaw, CLEARING),
    )(0.5),
    toes: 0,
  });
}

/*
 * A foot's rotation at a heading, its toes pitched down.
 */
function turned(yaw: number, pitch: number): IAutoMovieQuaternion {
  return humanPostureHeading({ yaw, pitch, roll: 0 });
}

/*
 * The foot's pitch in degrees, toes down, as it strikes, as its heel rises, as
 * it leaves and at mid-swing (Perry and Burnfield).
 */
const STRIKING: number = 20;
const RISING: number = 20;
const LEAVING: number = 45;
const CLEARING: number = 10;

/*
 * The ankle's lift at mid-swing, hip heights: a thigh flexed 20 degrees and a
 * knee 42.5 (Perry and Burnfield) on Winter's segment lengths.
 */
const LIFT: number = 0.063;
