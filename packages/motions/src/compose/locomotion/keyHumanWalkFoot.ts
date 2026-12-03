import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEnginePhysicalRotationVector,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanAdaptiveKnots } from "../../posture/internal/prepareHumanAdaptiveKnots";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { polynomialThroughReads } from "../prepared/polynomialThroughReads";
import { prepareHumanKeyReader } from "../prepared/prepareHumanKeyReader";
import { prepareRelateHumanRotation } from "../prepared/prepareRelateHumanRotation";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../internal/HUMAN_ARM_TRAJECTORY_STEP";
import type { IHumanWalkFootKey } from "./IHumanWalkFootKey";
import type { IHumanWalkPlan } from "./IHumanWalkPlan";
import type { IHumanWalkStep } from "./IHumanWalkStep";
import type { IHumanWalkPrint } from "./IHumanWalkPrint";
import { prepareWalkFootSwing, type IWalkFootEnd, type IWalkFootSwing } from "./walkFoot";
import { prepareWalkFootTakeoff } from "./walkFootTakeoff";
import { prepareWalkLegAnkleRange } from "./walkLeg";
import { prepareWalkReachSwingPrepareFlexion } from "./prepareWalkReachSwing";
import { WALK_REACH_FADE, walkReachPrepareSwing } from "./walkReach";

type IWalkSwingPelvis = Parameters<ReturnType<typeof walkReachPrepareSwing>>[0];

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
    prepareHumanFootOffset(body, side, "mtp")(),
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

/** The socket and seconds of one native walk's bearing phase. */
export interface IHumanWalkBearing {
  start: number;
  end: number;
  socket: IAutoMovieMotionHumanFoot.Socket;
}

/** Native display curves baked from a single world-space foot path. */
export interface IHumanWalkFootTracks {
  position: IAutoMovieMotionHumanPreparedCurve;
  rotation: IAutoMovieMotionHumanPreparedCurve;
  angles: IAutoMovieMotionHumanPreparedCurve;
  bearing: readonly IHumanWalkBearing[];
}

/**
 * Prepare native walk foot tracks on the planned footfalls.
 *
 * The heel and toe each hold their own world point while the ankle pitches.
 * The swing joins those same placements and clears the floor, limiting the
 * pitch against the already keyed hip while preserving the sole trajectory.
 * All geometry is baked before the evaluator closes the leg.
 *
 * @param body The measured body and its canonical sole geometry.
 * @param side The foot whose track is prepared.
 * @returns The plan stage. Its hip and pelvis read seconds from the first
 *   lift, while its start and end are action seconds.
 */
export function prepareHumanWalkFootTracks(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  plan: IHumanWalkPlan,
  hip: (time: number) => IAutoMovieVector3,
  pelvis: (time: number) => IWalkSwingPelvis,
  start: number,
  end: number,
) => IHumanWalkFootTracks {
  const heel: ReturnType<typeof prepareHumanFootOffset> =
    prepareHumanFootOffset(body, side, "heel");
  const toe: ReturnType<typeof prepareHumanFootOffset> =
    prepareHumanFootOffset(body, side, "toe");
  const ball: ReturnType<typeof prepareHumanFootOffset> =
    prepareHumanFootOffset(body, side, "ball");
  const offsets: Record<IAutoMovieMotionHumanFoot.Socket, (toes: number) => IAutoMovieVector3> =
    { heel, ball, toe };
  const lever: number = Math.max(
    AutoMovieEngineVector3.length(heel(0)),
    AutoMovieEngineVector3.length(ball(0)),
    AutoMovieEngineVector3.length(toe(0)),
  );
  const lowest: ReturnType<typeof prepareWalkFootTakeoff> =
    prepareWalkFootTakeoff(body, side);
  const ankleRange: ReturnType<typeof prepareWalkLegAnkleRange> =
    prepareWalkLegAnkleRange(body);
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (plan, hip, pelvis, start, end): IHumanWalkFootTracks => {
    const terrain: IHumanWalkPlan["ground"] = plan.ground;
    const clearanceAt: IWalkFootSwing["clearanceAt"] =
      terrain === undefined ? undefined : prepareTerrainClearance(body, side, terrain.height);
    const spans: IWalkFootSpan[] = [];
    const bearing: IHumanWalkBearing[] = [];
    const own: readonly IHumanWalkStep[] = plan.steps.filter(
      (step: IHumanWalkStep): boolean => step.side === side,
    );
    let footprint: IHumanWalkPrint = plan.entered.find(
      (print: IHumanWalkPrint): boolean => print.side === side,
    )!;
    const backward: readonly boolean[] = own.map(
      (step: IHumanWalkStep, i: number): boolean =>
        stepsBackward(i === 0 ? footprint : own[i - 1]!, step),
    );
    const backwardSwing: ReturnType<typeof walkReachPrepareSwing> | undefined =
      backward.includes(true) ? walkReachPrepareSwing(body, side) : undefined;
    const thigh: ReturnType<typeof prepareWalkReachSwingPrepareFlexion> | undefined =
      backwardSwing === undefined
        ? undefined
        : prepareWalkReachSwingPrepareFlexion(body, side);
    let time: number = 0;
    let strike: number = 0;
    const until: number = Math.max(plan.end, end - start);
    function hold(from: number, to: number, foot: IWalkFootEnd): void {
      if (to > from) spans.push({ start: from, end: to, hold: foot });
    }
    function plant(
      from: number,
      to: number,
      socket: IAutoMovieMotionHumanFoot.Socket,
    ): void {
      // The final landing is carried out even when there is no closing hold.
      if (to > from || (from === to && to === until))
        bearing.push({ start: from, end: to, socket });
    }
    function onHeel(until: number, down: IWalkFootEnd): void {
      const flatAt: number = Math.min(until, time + 0.2 * plan.period);
      if (strike < 0 && flatAt > time) {
        const rock: (pitch: number) => IWalkFootEnd =
          preparePivot(down, footprint, heel, false);
        const pitch: number = strike;
        spans.push({
          start: time,
          end: flatAt,
          read: (u: number): IWalkFootEnd => rock(pitch * (1 - share(u))),
        });
        hold(flatAt, until, down);
      } else hold(time, until, down);
      plant(time, until, "heel");
    }
    for (const [i, step] of own.entries()) {
      const down: IWalkFootEnd = flat(footprint, time);
      const pushAt: number = Math.max(time, step.lifts - 0.4 * plan.period);
      onHeel(pushAt, down);
      let from: IWalkFootEnd = down;
      if (step.lifts > pushAt) {
        const rock: (pitch: number) => IWalkFootEnd =
          preparePivot(down, footprint, toe, true);
        const pitch: (u: number) => readonly number[] = prepareHumanKeyReader({
          type: "scalar",
          keys: [
            { type: "stop", time: 0, value: 0 },
            { type: "pass", time: 0.5, value: RISING },
            { type: "stop", time: 1, value: LEAVING },
          ],
        });
        spans.push({
          start: pushAt,
          end: step.lifts,
          read: (u: number): IWalkFootEnd => rock(pitch(u)[0]!),
        });
        plant(pushAt, step.lifts, "toe");
        from = rock(LEAVING);
      }
      const landing: IWalkFootEnd = flat(step, step.lands);
      const range: ReturnType<typeof ankleRange> = ankleRange(step.yaw);
      const rock: (pitch: number) => IWalkFootEnd =
        preparePivot(landing, step, heel, false);
      strike = 0;
      if (step !== plan.steps.at(-1)) {
        const limited: IAutoMovieQuaternion = range(
          hip(step.lands),
          landing.ankle,
          rock(-STRIKING).rotation,
        );
        const relative: IAutoMovieQuaternion = step.rotation === undefined
          ? limited
          : AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(landing.rotation),
              limited,
            );
        strike = Math.min(0, -humanFootPitch(relative));
      }
      const to: IWalkFootEnd = rock(strike);
      const span: number = step.lands - step.lifts;
      const swing: (u: number) => IAutoMovieMotionHumanWalkFoot.IFoot =
        prepareWalkFootSwing(body, side, {
          from,
          to,
          end: span,
          velocity: { x: 0, y: 0, z: 0 },
          lift: WALK_NATIVE_SWING_LIFT,
          settles: true,
          impact: false,
          ...(clearanceAt === undefined ? {} : { clearanceAt }),
        });
      const flexion: number | undefined = backward[i]
        ? thigh!(pelvis(step.lifts), from.ankle)
        : undefined;
      const departure: (toes: number) => IAutoMovieVector3 =
        offsets[lowest(from).socket];
      const arrival: (toes: number) => IAutoMovieVector3 =
        offsets[lowest(to).socket];
      spans.push({
        start: step.lifts,
        end: step.lands,
        read: (u: number): IWalkFootEnd => {
          if (u === 0) return from;
          if (u === 1) return to;
          const sampled: IAutoMovieMotionHumanWalkFoot.IFoot = swing(u);
          const at: number = step.lifts + u * span;
          if (flexion !== undefined)
            return backwardSwing!(pelvis(at), sampled, u, undefined, 0, flexion);
          const { placement, toes }: IAutoMovieMotionHumanWalkFoot.IFoot = sampled;
          const { ankle, rotation }: IAutoMovieMotionHumanFoot.IPlacement = placement;
          const ranged: IAutoMovieQuaternion = range(
            hip(at),
            ankle,
            rotation,
          );
          if (ranged === rotation) return { ankle, rotation, toes };
          // The shared swing raises the sole before leaving its spot and
          // finishes travel before touchdown. Keep that sole path when
          // limiting the ankle, and carry the exact stance poses at both ends.
          const weight: number = share(Math.min(u, 1 - u) / WALK_REACH_FADE);
          const turned: IAutoMovieQuaternion =
            AutoMovieEngineQuaternion.prepareSlerp(rotation, ranged)(weight);
          const placed: IWalkFootEnd = { ankle, rotation: turned, toes };
          const local: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
            departure(toes),
            arrival(toes),
          )(share(u));
          const correction: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            AutoMovieEngineQuaternion.rotateVector(rotation, local),
            AutoMovieEngineQuaternion.rotateVector(turned, local),
          );
          if (clearanceAt !== undefined) {
            const shifted: IWalkFootEnd = {
              ...placed,
              ankle: { x: ankle.x + correction.x, y: ankle.y, z: ankle.z + correction.z },
            };
            shifted.ankle.y += clearanceAt(placement, toes) - clearanceAt(shifted, toes);
            return shifted;
          }
          return {
            rotation: turned,
            toes,
            ankle: AutoMovieEngineVector3.add(ankle, {
              ...correction,
              y: lowest({ ankle, rotation, toes }).point.y - lowest(placed).point.y,
            }),
          };
        },
      });
      footprint = step;
      time = step.lands;
    }
    onHeel(until, flat(footprint, time));
    return { ...bake(spans, start, lever), bearing };
  };
}

function prepareTerrainClearance(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  height: (point: IAutoMovieVector3) => number,
): NonNullable<IWalkFootSwing["clearanceAt"]> {
  const heel: ReturnType<typeof prepareHumanFootPoint> = prepareHumanFootPoint(body, side, "heel");
  const toe: ReturnType<typeof prepareHumanFootPoint> = prepareHumanFootPoint(body, side, "toe");
  const heelAt: ReturnType<typeof heel> = heel();
  return (foot, toes): number => {
    const back: IAutoMovieVector3 = heelAt(foot);
    const front: IAutoMovieVector3 = toe(toes)(foot);
    return Math.min(back.y - height(back), front.y - height(front));
  };
}

/** Read backwards travel from the prints and the pelvis's midswing heading. */
function stepsBackward(from: IHumanWalkPrint, to: IHumanWalkStep): boolean {
  const x: number = to.ankle.x - from.ankle.x;
  const z: number = to.ankle.z - from.ankle.z;
  const travel: number = Math.hypot(x, z);
  const yaw: number = to.heading * AutoMovieEngineQuaternion.DEG2RAD;
  // Match the 120-degree backwards sector of walkLocomoteSolve.
  return (
    travel > AutoMovieEngineFilmTolerance.REFINEMENT &&
    x * Math.sin(yaw) + z * Math.cos(yaw) < -0.5 * travel
  );
}

/** Rotate about a fixed sole socket, with counter-rotation at the toes. */
function preparePivot(
  level: IWalkFootEnd,
  print: IHumanWalkPrint,
  offset: (toes: number) => IAutoMovieVector3,
  articulated: boolean,
): (pitch: number) => IWalkFootEnd {
  const turned: (pitch: number) => IAutoMovieQuaternion = prepareTurned(print);
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    level.ankle,
    AutoMovieEngineQuaternion.rotateVector(level.rotation, offset(0)),
  );
  return (pitch: number): IWalkFootEnd => {
    const rotation: IAutoMovieQuaternion = turned(pitch);
    const toes: number = articulated ? pitch : 0;
    return {
      ankle: AutoMovieEngineVector3.subtract(
        point,
        AutoMovieEngineQuaternion.rotateVector(rotation, offset(toes)),
      ),
      rotation,
      toes,
    };
  };
}

/** One continuous piece of the foot path, on the walk's own clock. */
interface IWalkFootSpan {
  start: number;
  end: number;
  hold?: IWalkFootEnd;
  read?: (u: number) => IWalkFootEnd;
}

/**
 * Fit the shared ankle, attitude and toe path at preparation only, using the
 * existing AutoKnots trajectory (Vitenti et al. 2024). A flat hold is one
 * constant piece. Scaling radians to metres gives all lanes the same error
 * budget at the sole. Playback still reads native polynomial tracks.
 */
function bake(
  spans: readonly IWalkFootSpan[],
  start: number,
  lever: number,
): Pick<IHumanWalkFootTracks, "position" | "rotation" | "angles"> {
  const toeLever: number = (lever * Math.PI) / 180;
  const times: number[] = [start];
  const position: number[] = [];
  const rotation: number[] = [];
  const angles: number[] = [];
  const origins: number[] = [];
  for (const span of spans) {
    const first: IWalkFootEnd = span.hold ?? span.read!(0);
    const origin: IAutoMovieQuaternion = first.rotation;
    const relative: ReturnType<typeof prepareRelateHumanRotation> =
      prepareRelateHumanRotation(quaternion(origin));
    const duration: number = span.end - span.start;
    const knots: ReturnType<typeof prepareHumanAdaptiveKnots> | undefined =
      span.read === undefined ? undefined : prepareHumanAdaptiveKnots({
        start: 0,
        end: 1,
        finest: Math.min(0.2, HUMAN_ARM_TRAJECTORY_STEP / duration),
        tolerance: { kind: "absolute", absolute: AutoMovieEngineFilmTolerance.REFINEMENT },
        evaluate: (u: number): readonly number[] => {
          const { ankle, rotation, toes }: IWalkFootEnd =
            u === 0 ? first : span.read!(u);
          const v: readonly number[] = relative(quaternion(rotation));
          return [
            ankle.x, ankle.y, ankle.z,
            v[0]! * lever, v[1]! * lever, v[2]! * lever, toes * toeLever,
          ];
        },
      });
    const breaks: readonly number[] = knots?.times ?? [0, 1];
    for (let i: number = 1; i < breaks.length; ++i) {
      const a: number = breaks[i - 1]!;
      const b: number = breaks[i]!;
      const end: number = start + (b === 1 ? span.end : span.start + b * duration);
      const length: number = end - times.at(-1)!;
      times.push(end);
      if (knots === undefined) {
        origins.push(...quaternion(origin));
        position.push(first.ankle.x, ...ZERO_TAIL, first.ankle.y, ...ZERO_TAIL,
          first.ankle.z, ...ZERO_TAIL);
        rotation.push(0, ...ZERO_TAIL, 0, ...ZERO_TAIL, 0, ...ZERO_TAIL);
        angles.push(first.toes, ...ZERO_TAIL, 0, ...ZERO_TAIL, 0, ...ZERO_TAIL);
        continue;
      }
      const reads: readonly (readonly number[])[] = Array.from(
        { length: 6 },
        (_: unknown, j: number): readonly number[] =>
          j === 0 ? knots.values[i - 1]! :
          j === 5 ? knots.values[i]! :
          knots.trajectory.position(a + ((b - a) * j) / 5),
      );
      function at(value: readonly number[]): readonly number[] {
        return quaternion(AutoMovieEngineQuaternion.multiply(
          origin,
          AutoMovieEnginePhysicalRotationVector.exp({
            x: value[3]! / lever,
            y: value[4]! / lever,
            z: value[5]! / lever,
          }),
        ));
      }
      const rotated: (value: readonly number[]) => readonly number[] =
        prepareRelateHumanRotation(at(reads[0]!));
      origins.push(...at(reads[0]!));
      const vectors: readonly (readonly number[])[] = reads.map(
        (read: readonly number[]): readonly number[] => rotated(at(read)),
      );
      for (const axis of [0, 1, 2])
        position.push(...polynomialThroughReads(reads.map((r) => r[axis]!), length));
      for (const axis of [0, 1, 2])
        rotation.push(...polynomialThroughReads(vectors.map((r) => r[axis]!), length));
      angles.push(
        ...polynomialThroughReads(reads.map((r) => r[6]! / toeLever), length),
        0, ...ZERO_TAIL, 0, ...ZERO_TAIL,
      );
    }
  }
  return {
    position: { times, width: 3, degree: 5, coefficients: position },
    rotation: { times, width: 4, degree: 5, coefficients: rotation, origins },
    angles: { times, width: 3, degree: 5, coefficients: angles },
  };
}

function quaternion(q: IAutoMovieQuaternion): readonly number[] {
  return [q.x, q.y, q.z, q.w];
}

const ZERO_TAIL: readonly number[] = [0, 0, 0, 0, 0];

/*
 * The foot flat on its print, at rest.
 */
function flat(print: IHumanWalkPrint, time: number): IHumanWalkFootKey {
  return {
    type: "stop",
    time,
    ankle: print.ankle,
    rotation: print.rotation ?? levelPitch(print.yaw, 0),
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
      const rotation: IAutoMovieQuaternion = prepareTurned(print)(pitch);
      return {
        type: "pass",
        time,
        ankle: AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.add(
            print.ankle,
            AutoMovieEngineQuaternion.rotateVector(
              print.rotation ?? levelPitch(print.yaw, 0),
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
    y: WALK_NATIVE_SWING_LIFT * body.measure.hipHeight,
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
      prepareTurned(from)(CLEARING),
      prepareTurned(to)(CLEARING),
    )(0.5),
    toes: 0,
  });
}

/*
 * Rock about the print's own lateral axis. The flat gait keeps its existing
 * rotation arithmetic where the print has no separate support frame.
 */
function prepareTurned(print: IHumanWalkPrint): (pitch: number) => IAutoMovieQuaternion {
  const { yaw, rotation }: IHumanWalkPrint = print;
  return rotation === undefined
    ? (pitch: number): IAutoMovieQuaternion => levelPitch(yaw, pitch)
    : (pitch: number): IAutoMovieQuaternion => pitch === 0
      ? rotation
      : AutoMovieEngineQuaternion.multiply(rotation, PITCH(pitch));
}

const PITCH: (pitch: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });

function levelPitch(yaw: number, pitch: number): IAutoMovieQuaternion {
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
export const WALK_NATIVE_SWING_LIFT: number = 0.063;
