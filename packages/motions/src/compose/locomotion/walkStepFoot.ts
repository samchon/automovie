import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareWalkFootStance } from "./walkFootStance";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { walkFootStanceInstants } from "./walkFootStance";
import { WALK_REACH_TWIST } from "./walkReach";
import { WALK_FOOT_STIFF_PUSH } from "./walkFoot";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { STAND_TOE_OUT } from "./STAND_TOE_OUT";

/*
 * Each foot's schedule in a walk's footstep plan (`walkSteps`): from its
 * footfalls, the stance it holds before its first toe-off, the swing between a
 * toe-off and the next heel strike, and the stance on each footprint after it,
 * the rockers of each stance being `walkFoot`'s.
 */

/*
 * The toe-off pitch of a straight step, degrees toes-down: the toes' joints
 * are extended about 55° at the end of pre-swing, the toes still flat on the
 * floor and the knee 40° bent (Perry and Burnfield). A shallower foot leaves
 * the ankle behind the advancing hip, so the trailing knee straightens
 * through pre-swing where it bends.
 */
export const WALK_STEP_FOOT_PUSH: number = 55;

/*
 * The share of its straight push-off pitch a foot turned from the pelvis by
 * `walkReach.TWIST` keeps: the ankle plantarflexion at toe-off of a step turn
 * against straight walking, 1.37° against 10.37° (Ficanha, Rastgaar, Moridian
 * and Mahmoudian 2013, ASME DSCC2013-3782, motion capture; the straight value
 * as the same group reports it in US patent 9,849,003), a turning step
 * pivoting more and pushing less in the sagittal plane (Hase and Stein
 * 1999).
 */
export const WALK_STEP_FOOT_TURNED_SHARE: number = 1.37 / 10.37;

/*
 * One footfall.
 */
export interface IWalkStepFootStep {
  /*
   * The foot.
   */
  side: AutoMovieHumanSide;

  /*
   * When the heel strikes, seconds.
   */
  heelStrike: number;

  /*
   * When the foot left for this footfall, seconds.
   */
  toeOff: number;

  /*
   * The foot flat on its footprint.
   */
  flat: IAutoMovieMotionHumanFoot.IPlacement;

  /*
   * The footprint's heading, degrees.
   */
  heading: number;

  /*
   * The toe-off pitch of the foot leaving for this footfall, degrees,
   * negative.
   */
  push: number;

  /*
   * Whether the foot travels backward to this footfall: its stances' rockers
   * run in reverse (`walkFootStance`). False when absent.
   */
  backward?: boolean;

  /*
   * The next forefoot or heel plant carried from an outgoing run.
   */
  inherited?: IWalkStepFootInherited;

  /*
   * Whether the footfall is a step turn in place at the arrival: its stance
   * stands flat, with no heel strike or forefoot push, as a turn in place's
   * do. False when absent.
   */
  inPlace?: boolean;
}

/*
 * Material contact and the displayed foot arriving at it.
 */
export interface IWalkStepFootInherited extends IAutoMovieMotionHumanWalkFoot.IFoot {
  /*
   * Contact offset in the entering foot's own frame, if declared.
   */
  contact?: IAutoMovieVector3;
  /*
   * Fixed world contact point, metres.
   */
  anchor: IAutoMovieVector3;
  /*
   * Foot socket that retains the anchor through the first stance.
   */
  socket: "heel" | "mtp";
}

/*
 * A foot that enters a walk in the air, as a hurdler's trail leg comes over
 * the bar: where it is and how fast it moves at the start.
 */
export interface IWalkStepFootAirborne {
  /*
   * The foot at the start: its placement, world metres, and toes.
   */
  foot: IAutoMovieMotionHumanWalkFoot.IFoot;

  /*
   * Its ankle's velocity at the start, world metres per second.
   */
  velocity: IAutoMovieVector3;
}

/*
 * The leg and full step a shorter step's push-off is scaled against
 * (`pushed`).
 */
export interface IWalkStepFootReach {
  /*
   * The leg's length, hip to floor, metres.
   */
  leg: number;

  /*
   * The gait's full step at its pace, metres.
   */
  full: number;
}

/*
 * A footfall of a foot's schedule with the stance before it.
 */
interface IScheduled {
  /*
   * The footfall; none after the last.
   */
  step: IWalkStepFootStep | undefined;

  /*
   * The stance it leaves.
   */
  stance: (t: number) => IAutoMovieMotionHumanWalkFoot.IFoot;

  /*
   * Where its swing starts and ends; none after the last.
   */
  swing:
    | {
        from: IAutoMovieMotionHumanWalkFoot.IFoot;
        to: IAutoMovieMotionHumanWalkFoot.IFoot;
      }
    | undefined;
}

/*
 * A scheduled swing and its position among that foot's footfalls.
 */
export interface IWalkStepFootFlight extends IAutoMovieMotionHumanWalkFoot.IScheduledSwing {
  place: number;
}

/*
 * The foot schedule with a direct reference to the active footfall.
 */
export interface IWalkStepFootScheduled extends IAutoMovieMotionHumanWalkFoot.IScheduled {
  swing?: IWalkStepFootFlight;
}

interface IWindowsResult {
  events: IWindowsEvent[];
  stances: IWindowsStance[];
}

interface IWindowsStance extends IWindowsLanding {
  side: AutoMovieHumanSide;
  end: number;
}

interface IWindowsLanding {
  start: number;
  inPlace?: true;
}

interface IWindowsEvent {
  name: string;
  time: number;
}

/*
 * Ease a previously scheduled landing into its new gait about the same sole
 * datum.
 */
function prepareInheritedStance(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  foot: IWalkStepFootInherited,
  strike: number,
  leaving: number,
  typical: number,
  staged: (t: number) => IAutoMovieMotionHumanWalkFoot.IFoot,
): (t: number) => IAutoMovieMotionHumanWalkFoot.IFoot {
  const settle: number = Math.min(typical, leaving - strike) / 3;
  const placed: IAutoMovieMotionHumanWalkFoot.IFoot = staged(strike + settle);
  const output: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    foot.socket,
  )();
  const input: IAutoMovieVector3 = foot.contact ?? output;
  const contact: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(input, output);
  const anchor: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(
      foot.anchor,
      AutoMovieEngineVector3.add(
        placed.placement.ankle,
        AutoMovieEngineQuaternion.rotateVector(
          placed.placement.rotation,
          output,
        ),
      ),
    );
  const turn: (
    ratio: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement["rotation"] =
    AutoMovieEngineQuaternion.prepareSlerp(
      foot.placement.rotation,
      placed.placement.rotation,
    );
  const toes: number = placed.toes - foot.toes;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): IAutoMovieMotionHumanWalkFoot.IFoot => {
    if (t <= strike) return { placement: foot.placement, toes: foot.toes };
    if (t >= strike + settle) return staged(t);
    const ratio: number = share((t - strike) / settle);
    const rotation: IAutoMovieMotionHumanFoot.IPlacement["rotation"] =
      turn(ratio);
    return {
      placement: {
        rotation,
        ankle: AutoMovieEngineVector3.subtract(
          anchor(ratio),
          AutoMovieEngineQuaternion.rotateVector(rotation, contact(ratio)),
        ),
      },
      toes: foot.toes + toes * ratio,
    };
  };
}

/*
 * Set each footfall's push-off: a foot turned from the pelvis at its toe-off
 * pushes off less, since a turning step pivots more and pushes less in the
 * sagittal plane (Hase and Stein 1999): the pitch falls to `TURNED_SHARE` of
 * the straight one (Ficanha et al. 2013) as the turn reaches
 * `walkReach.TWIST`, linearly between (the interpolation is provisional, no
 * intermediate turn having been read), and a leg kept straight leaves the
 * floor nearly flat, a steep push-off needing the knee it does not bend.
 *
 * With a `reach`, a foot closer behind the other than the gait's full step
 * pushes off less: the heel rises only as far as the trailing leg must
 * lengthen to reach its foot behind the hip. In double support the hip lies
 * midway between the feet, so a gap g between the footprint the foot leaves
 * and the other foot's footprint at its toe-off puts its foot g/2 behind,
 * which a leg of length l reaches by lengthening `sqrt(l^2 + (g/2)^2) - l`,
 * about the square of the gap. In full stride the gap is one full step. The
 * sine of the pitch, the heel's rise about the toes' joint, scales by that
 * lengthening's share of the full step's: a shuffle of a few centimetres,
 * or a first step leaving from beside the other foot, leaves the floor
 * nearly flat, a full step at the full pitch, and a gap at or beyond the
 * full step keeps the full pitch.
 * Parameter steps: The footfalls, in order.
 * Parameter start: Each foot flat where the walk begins.
 * Parameter yaw: The pelvis's heading at a second, degrees.
 * Parameter push: The straight full step's push-off pitch, degrees toes-down.
 * Parameter stiff: The leg kept straight, if any.
 * Parameter reach: The leg and the full step a shorter gap is scaled
 * against; every step pushes at the full pitch when absent.
 * Returns: The footfalls with their push-offs.
 */
export function walkStepFootPushed(
  steps: readonly IWalkStepFootStep[],
  start: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  yaw: (t: number) => number,
  push: number,
  stiff?: AutoMovieHumanSide,
  reach?: IWalkStepFootReach,
): IWalkStepFootStep[] {
  const pitchOf: (gap: number) => number = preparePitch(push, reach);
  const left: IFootprints = prepareFootprints(steps, start.left, "left");
  const right: IFootprints = prepareFootprints(steps, start.right, "right");
  return steps.map((step: IWalkStepFootStep): IWalkStepFootStep => {
    const own: boolean = step.side === "left";
    const { leaving, from }: ILeaving = (own ? left : right).before(step);
    const turned: number = AutoMovieEngineMath.wrapDegrees(
      leaving -
        (yaw(step.toeOff) + (own ? STAND_TOE_OUT : -STAND_TOE_OUT)),
    );
    // The gap along the floor from the footprint the foot leaves to the
    // other foot's footprint at its toe-off.
    const ahead: IAutoMovieVector3 = (own ? right : left).stood(step.toeOff);
    const gap: number = Math.hypot(ahead.x - from.x, ahead.z - from.z);
    const pushed: number =
      -pitchOf(gap) *
      (1 -
        (1 - WALK_STEP_FOOT_TURNED_SHARE) *
          Math.min(1, Math.abs(turned) / WALK_REACH_TWIST));
    return {
      ...step,
      push:
        stiff === step.side ? Math.max(pushed, -WALK_FOOT_STIFF_PUSH) : pushed,
    };
  });
}

/*
 * The push-off pitch at a gap between the feet, degrees toes-down.
 */
function preparePitch(
  push: number,
  reach: IWalkStepFootReach | undefined,
): (gap: number) => number {
  if (reach === undefined || reach.full === 0) return (): number => push;
  const l: number = reach.leg;
  function lengthening(gap: number): number {
    return Math.sqrt(l * l + (gap * gap) / 4) - l;
  }
  const full: number = lengthening(reach.full);
  if (full === 0) return (): number => push;
  const sine: number = Math.sin((push * Math.PI) / 180);
  return (gap: number): number =>
    (Math.asin(sine * Math.min(1, lengthening(gap) / full)) * 180) / Math.PI;
}

/*
 * A foot's footprints over its footfalls.
 */
interface IFootprints {
  /*
   * What it stands on before a footfall of its own.
   */
  before: (step: IWalkStepFootStep) => ILeaving;

  /*
   * Where it stands at a second: the last footprint it landed on by then, or
   * where it stood at the start.
   */
  stood: (t: number) => IAutoMovieVector3;
}

/*
 * A footprint a foot leaves.
 */
interface ILeaving {
  /*
   * Its heading, degrees.
   */
  leaving: number;

  /*
   * Its ankle, world metres.
   */
  from: IAutoMovieVector3;
}

/*
 * A foot's footprints.
 */
function prepareFootprints(
  steps: readonly IWalkStepFootStep[],
  start: IAutoMovieMotionHumanFoot.IPlacement,
  side: AutoMovieHumanSide,
): IFootprints {
  const own: readonly IWalkStepFootStep[] = steps.filter(
    (step: IWalkStepFootStep): boolean => step.side === side,
  );
  const strike = (index: number): number => own[index]!.heelStrike;
  const landed: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(own.length, strike);
  const reached: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(own.length, strike);
  const opening: ILeaving = {
    leaving: humanFootHeading(start.rotation),
    from: start.ankle,
  };
  return {
    before: (step: IWalkStepFootStep): ILeaving => {
      const previous: IWalkStepFootStep | undefined =
        own[reached(step.heelStrike) - 1];
      return previous === undefined
        ? opening
        : { leaving: previous.heading, from: previous.flat.ankle };
    },
    stood: (t: number): IAutoMovieVector3 =>
      own[landed(t) - 1]?.flat.ankle ?? start.ankle,
  };
}

/*
 * The named instants and each foot's stance spans of a walk's footfalls.
 * Parameter steps: The footfalls, in order.
 * Parameter last: The last footfall, seconds.
 * Parameter duration: The walk's length, seconds.
 * Returns: Each foot's numbered toe-offs and heel strikes with the last
 * footfall and the arrival, in time order, and each foot's stances from the
 * start to the end.
 */
export function walkStepFootWindows(
  steps: readonly IWalkStepFootStep[],
  last: number,
  duration: number,
): IWindowsResult {
  let left: number = 0;
  let right: number = 0;
  const events: IWindowsEvent[] = [];
  for (const { side, toeOff, heelStrike } of steps) {
    const count: number = side === "left" ? ++left : ++right;
    events.push(
      { name: `${side}ToeOff${count}`, time: toeOff },
      { name: `${side}HeelStrike${count}`, time: heelStrike },
    );
  }
  events.push(
    { name: "lastFootfall", time: last },
    { name: "arrive", time: duration },
  );
  events.sort((a: IWindowsEvent, b: IWindowsEvent): number => a.time - b.time);
  const stances: IWindowsStance[] = [];
  for (const side of ["left", "right"] as const) {
    let landed: IWindowsLanding = { start: 0 };
    for (const step of steps) {
      if (step.side !== side) continue;
      // A foot entered in the air swings from the start: no stance before it.
      if (step.toeOff > landed.start)
        stances.push({ side, ...landed, end: step.toeOff });
      landed = {
        start: step.heelStrike,
        ...(step.inPlace === true ? { inPlace: true } : {}),
      };
    }
    stances.push({ side, ...landed, end: duration });
  }
  return { events, stances };
}

/*
 * A foot's schedule over its footfalls.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter start: The foot flat where the walk begins.
 * Parameter own: The foot's footfalls, in order.
 * Parameter typical: The gait's cruising stance, seconds, which an opening or
 * closing stance's rockers take their shares of
 * (`walkFootStance`).
 * Parameter raised: How far the gait holds the heels off the floor, degrees.
 * Parameter inPlace: A stepping turn without a heel strike or forefoot push.
 * Parameter airborne: A foot entered in the air, its first footfall's toe-off at
 * the start: its first swing leaves from where it is, with the velocity it
 * entered with, instead of from an opening stance. Absent for a foot
 * standing at the start.
 * Parameter landing: The stance a raised gait's closing stance takes its
 * rockers' shares of (`walkFootStance`); `typical` when absent.
 * Returns: The foot's scheduled stance at a second, with its swing while it
 * swings.
 */
export function prepareWalkStepFootSchedule(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  start: IAutoMovieMotionHumanFoot.IPlacement,
  own: readonly IWalkStepFootStep[],
  typical: number,
  raised: number,
  inPlace: boolean = false,
  airborne?: IWalkStepFootAirborne,
  landing: number = typical,
): (t: number) => IWalkStepFootScheduled {
  const stance: ReturnType<typeof prepareWalkFootStance> =
    prepareWalkFootStance(body, side);
  const footfalls: readonly (IWalkStepFootStep | undefined)[] = [
    ...own,
    undefined,
  ];
  const stances: readonly IScheduled["stance"][] = footfalls.map(
    (next: IWalkStepFootStep | undefined, i: number): IScheduled["stance"] => {
      const previous: IWalkStepFootStep | undefined = own[i - 1];
      const flat: IAutoMovieMotionHumanFoot.IPlacement =
        previous?.flat ?? start;
      const facing: number =
        previous?.heading ?? humanFootHeading(start.rotation);
      const strike: number = previous?.heelStrike ?? -Infinity;

      // The opening stance follows its first step's direction; later ones
      // retain the direction of the footprint they stand on.
      const backward: boolean = (previous ?? next)?.backward === true;
      const staged =
        inPlace || previous?.inPlace === true
          ? (): IAutoMovieMotionHumanWalkFoot.IFoot => ({
              placement: {
                ankle: { ...flat.ankle },
                rotation: { ...flat.rotation },
              },
              toes: 0,
            })
          : stance(
              flat,
              facing,
              strike,
              next?.toeOff ?? Infinity,
              next?.push ?? -WALK_STEP_FOOT_PUSH,
              typical,
              raised,
              backward,
              landing,
            );
      return previous?.inherited === undefined
        ? staged
        : prepareInheritedStance(
            body,
            side,
            previous.inherited,
            strike,
            next?.toeOff ?? Infinity,
            typical,
            staged,
          );
    },
  );
  const scheduled: readonly IScheduled[] = footfalls.map(
    (step: IWalkStepFootStep | undefined, i: number): IScheduled => ({
      step,
      stance: stances[i]!,
      swing:
        step === undefined
          ? undefined
          : {
              from:
                i === 0 && airborne !== undefined
                  ? {
                      placement: {
                        ankle: { ...airborne.foot.placement.ankle },
                        rotation: { ...airborne.foot.placement.rotation },
                      },
                      toes: airborne.foot.toes,
                    }
                  : stances[i]!(step.toeOff),
              to: stances[i + 1]!(step.heelStrike),
            },
    }),
  );
  const next: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      own.length,
      (index: number): number => own[index]!.heelStrike,
    );
  return (t: number): IWalkStepFootScheduled => {
    const place: number = next(t);
    const { step, stance: stood, swing }: IScheduled = scheduled[place]!;
    if (step === undefined || swing === undefined) return stood(t);
    // Before the start a foot entered in the air was moving as it entered,
    // so its swing leaves with the entry's velocity.
    if (place === 0 && airborne !== undefined && t < step.toeOff)
      return {
        placement: {
          ankle: AutoMovieEngineVector3.add(
            airborne.foot.placement.ankle,
            AutoMovieEngineVector3.scale(airborne.velocity, t - step.toeOff),
          ),
          rotation: { ...airborne.foot.placement.rotation },
        },
        toes: airborne.foot.toes,
      };
    if (t < step.toeOff) return stood(t);
    const u: number = (t - step.toeOff) / (step.heelStrike - step.toeOff);
    const end: IAutoMovieMotionHumanWalkFoot.IFoot =
      u < 0.5 ? swing.from : swing.to;
    return {
      placement: {
        ankle: { ...end.placement.ankle },
        rotation: { ...end.placement.rotation },
      },
      toes: end.toes,
      swing: { place, u, off: step.toeOff, on: step.heelStrike },
    };
  };
}

/*
 * The seconds inside a foot's stances where their rockers hand over
 * (`walkFootStance.instants`), and where a landing carried from an outgoing
 * run has eased into its new stance: the knots its stance pitch is solved at
 * besides its toe-offs and heel strikes. A step turn in place stands flat and
 * has none.
 * Parameter own: The foot's footfalls, in order.
 * Parameter typical: The gait's cruising stance, seconds.
 * Parameter raised: How far the gait holds the heels off the floor, degrees.
 * Parameter inPlace: A stepping turn, whose stances stand flat.
 * Parameter landing: A raised gait's closing stance, seconds.
 * Returns: The seconds, in order.
 */
export function walkStepFootRockers(
  own: readonly IWalkStepFootStep[],
  typical: number,
  raised: number,
  inPlace: boolean,
  landing: number = typical,
): number[] {
  if (inPlace) return [];
  const out: number[] = [];
  for (let i: number = 0; i <= own.length; i++) {
    const previous: IWalkStepFootStep | undefined = own[i - 1];
    const next: IWalkStepFootStep | undefined = own[i];
    if (previous?.inPlace === true) continue;
    const strike: number = previous?.heelStrike ?? -Infinity;
    const toeOff: number = next?.toeOff ?? Infinity;
    out.push(
      ...walkFootStanceInstants(
        strike,
        toeOff,
        typical,
        raised,
        (previous ?? next)?.backward === true,
        landing,
      ),
    );
    if (previous?.inherited !== undefined)
      out.push(strike + Math.min(typical, toeOff - strike) / 3);
  }
  return out.sort((a: number, b: number): number => a - b);
}
