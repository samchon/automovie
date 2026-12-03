import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieMotionHumanWalkSteps,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { WalkPace } from "./WalkPace";
import type { WalkPath } from "./WalkPath";
import { prepareWalkRoot } from "./walkRoot";
import { walkStepFootPushed } from "./walkStepFoot";
import { walkFootStanceLanding } from "./walkFootStance";
import { prepareWalkStepFootSchedule } from "./walkStepFoot";
import { prepareWalkStrideFlying } from "./walkStride";
import { walkStepFootRockers } from "./walkStepFoot";
import { prepareHumanTrunkPosePivot } from "../internal/humanTrunkPosePivot";
import type { IWalkStepFootStep } from "./walkStepFoot";
import type { IWalkStepFootScheduled } from "./walkStepFoot";
import { WALK_STEP_FOOT_PUSH } from "./walkStepFoot";
import type { IRunStanceStance } from "./runStance";

/*
 * A walk's feet and pelvis (`walkSteps.plan`): each footfall's straight push,
 * each foot's scheduled stance from its own footfalls, and the pelvis path,
 * progression with smooth start and stop, sway and bob, read from the plan's
 * input, body, footfalls, path, pace and timing.
 * Parameter scope: What the plan schedules its feet and pelvis from.
 * Returns: The first left heel strike, each foot's footfalls and schedule, and
 * the pelvis's path and stride amount.
 */
export function walkStepsPelvis(
  scope: IWalkStepsPelvisScope,
): IWalkStepsPelvisPelvis {
  const {
    input,
    body,
    start,
    path,
    pace,
    flight,
    facing,
    inPlace,
    raised,
    steps,
    doubleFlight,
    extra,
    yawAt,
    T,
    swing,
    lag,
    first,
    front,
    progress,
    along$,
    faced$,
  }: IWalkStepsPelvisScope = scope;
  // The pelvis: progression with smooth start and stop, sway and bob.
  // It stops over the closing pair of its travel, the footfall that first
  // reaches the arrival and the one that closes up to it; footfalls taken in
  // place after them (`extra`) turn a body already at rest, as an opening
  // turn does before its travel.
  const braking: number = Math.max(0, steps.length - 2 - (extra ?? 0));
  // A flight gait's straight push is its stance's own (`runStance`).
  const pushed: readonly IWalkStepFootStep[] = inPlace
    ? steps
    : walkStepFootPushed(
        steps,
        start,
        yawAt,
        flight?.push ?? WALK_STEP_FOOT_PUSH,
        input.gait?.stiff,
        // A walking step shorter than the full one pushes off less; a flight
        // gait's push is its stance's own.
        flight === undefined
          ? { leg: body.measure.hipHeight, full: input.longest }
          : undefined,
      );
  const gaitBob: IPlanGaitBob | undefined = flight?.bob ?? input.gait?.bob;
  // A cruising stance runs from a heel strike to the same foot's toe-off
  // two steps on: two periods less a swing.
  const typical: number = 2 * T - swing;
  // A raised gait's closing stance lands heel first, a walking stance's
  // rockers at the gait's period (`walkFootStance.landing`).
  const landing: number = walkFootStanceLanding(T);
  const left: IWalkStepFootStep[] = pushed.filter(
    (s: IWalkStepFootStep): boolean => s.side === "left",
  );
  const right: IWalkStepFootStep[] = pushed.filter(
    (s: IWalkStepFootStep): boolean => s.side === "right",
  );
  const firstLeft: number = left[0]!.heelStrike;
  // A gait entered in stride swings the foot in the air from where it is (`walkStride`).
  const flying: ReturnType<typeof prepareWalkStrideFlying> =
    prepareWalkStrideFlying(input.entry, doubleFlight);
  function scheduled(
    side: AutoMovieHumanSide,
    start: IAutoMovieMotionHumanFoot.IPlacement,
    own: readonly IWalkStepFootStep[],
  ): (t: number) => IWalkStepFootScheduled {
    return prepareWalkStepFootSchedule(
      body,
      side,
      start,
      own,
      typical,
      raised,
      inPlace,
      flying(side),
      landing,
    );
  }
  const leftFoot: (t: number) => IWalkStepFootScheduled =
    scheduled("left", start.left, left);
  const rightFoot: (t: number) => IWalkStepFootScheduled =
    scheduled("right", start.right, right);
  function foot(
    side: AutoMovieHumanSide,
    t: number,
  ): IWalkStepFootScheduled {
    return side === "left" ? leftFoot(t) : rightFoot(t);
  }
  // The schedule places upright hips, then the posture tilts about them.
  // Undo the entry's tilt about the same pivot before anchoring that schedule.
  const entered: IAutoMovieMotionHumanWalkSteps.IInput["entry"]["posture"] =
    input.entry.posture;
  const startRoot: IAutoMovieVector3 =
    entered.pitch === 0 && entered.roll === 0
      ? entered.root
      : prepareHumanTrunkPosePivot(body)(entered, {
          pitch: -entered.pitch,
          roll: -entered.roll,
        }).root;
  const { root, amount }: Pick<IWalkStepsPelvisPelvis, "root" | "amount"> =
    inPlace
      ? {
          root: (): IAutoMovieVector3 => ({ ...startRoot }),
          amount: (): number => 0,
        }
      : prepareWalkRoot({
          body,
          start: startRoot,
          period: T,
          lag,
          first,
          last: steps[braking + 1]!.heelStrike,
          front,
          swing,
          stop: steps[braking]!.heelStrike,
          firstLeft,
          bob: gaitBob,
          step: pace.stride,
          full: input.longest,
          ...(gaitBob !== undefined || input.travel !== undefined || swing >= T
            ? {}
            : { walkingSpeed: pace.stride / T }),
          progress,
          yaw: yawAt,
          at: (s: number): IAutoMovieVector3 => path.at(s),
          heading:
            facing === undefined
              ? along$
              : (_s: number, point: IAutoMovieVector3): number =>
                  faced$(point),
        });

  // Each foot's rocker hand-overs, the knots its stance pitch is solved at.
  const rockers: Record<AutoMovieHumanSide, number[]> = {
    left: walkStepFootRockers(left, typical, raised, inPlace, landing),
    right: walkStepFootRockers(right, typical, raised, inPlace, landing),
  };
  return { firstLeft, own: { left, right }, foot, root, amount, rockers };
}

/*
 * What a walk's feet and pelvis read and what they are.
 */

/*
 * What a walk plan schedules its feet and pelvis from.
 */
export interface IWalkStepsPelvisScope {
  /*
   * Both feet were airborne at an outgoing running cut.
   */
  doubleFlight: boolean;

  /*
   * The walk's input.
   */
  input: IAutoMovieMotionHumanWalkSteps.IInput;

  /*
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * Each foot's entered placement, laid flat.
   */
  start: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

  /*
   * The walk's path on the floor.
   */
  path: WalkPath;

  /*
   * The walk's pace.
   */
  pace: WalkPace;

  /*
   * A flight gait's stance, if the gait has flight.
   */
  flight: IRunStanceStance | undefined;

  /*
   * What the walk faces; its way when absent.
   */
  facing: IAutoMovieMotionHumanWalkFacing.IFacing | undefined;

  /*
   * Whether the walk turns in place.
   */
  inPlace: boolean;

  /*
   * A flight gait's held heel rise.
   */
  raised: number;

  /*
   * The footfalls.
   */
  steps: IWalkStepFootStep[];

  /*
   * The pelvis's heading at a second.
   * Parameter t: Action seconds.
   * Returns: The heading, degrees.
   */
  yawAt: (t: number) => number;

  /*
   * The step period, seconds.
   */
  T: number;

  /*
   * The swing, seconds.
   */
  swing: number;

  /*
   * The opening turn's time, seconds.
   */
  lag: number;

  /*
   * The first toe-off, seconds.
   */
  first: number;

  /*
   * The footfalls taken in place at the end (`walkSteps`); none when absent.
   */
  extra?: number;

  /*
   * The step periods a footprint lies ahead of its heel strike.
   */
  front: number;

  /*
   * The pelvis's distance along the path at a second.
   * Parameter t: Action seconds.
   * Returns: The distance, metres.
   */
  progress: (t: number, film?: number) => number;

  /*
   * The path's heading at a distance, nearest the starting heading.
   * Parameter s: The distance, metres.
   * Returns: The heading, degrees.
   */
  along$: (s: number) => number;

  /*
   * The heading faced at a floor point, nearest the starting heading.
   * Parameter at: The floor point.
   * Returns: The heading, degrees.
   */
  faced$: (at: IAutoMovieVector3) => number;
}

/*
 * The feet's schedules and the pelvis's path.
 */
export interface IWalkStepsPelvisPelvis {
  /*
   * The first left heel strike, seconds.
   */
  firstLeft: number;

  /*
   * Each foot's own footfalls.
   */
  own: Record<AutoMovieHumanSide, IWalkStepFootStep[]>;

  /*
   * A foot's scheduled state at a second.
   * Parameter side: The foot.
   * Parameter t: Action seconds.
   * Returns: The scheduled state.
   */
  foot: (
    side: AutoMovieHumanSide,
    t: number,
  ) => IWalkStepFootScheduled;

  /*
   * The pelvis path (`IAutoMovieMotionHumanWalkSteps.IPlan.root`).
   */
  root: (t: number, film?: number) => IAutoMovieVector3;

  /*
   * The stride's amount (`IAutoMovieMotionHumanWalkSteps.IPlan.amount`).
   */
  amount: IAutoMovieMotionHumanWalkSteps.IPlan["amount"];

  /*
   * Each foot's rocker hand-overs inside its stances, seconds, in order
   * (`walkStepFoot.rockers`).
   */
  rockers: Record<AutoMovieHumanSide, number[]>;
}

interface IPlanGaitBob {
  mean: number;
  amplitude: number;
}
