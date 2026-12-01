import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieMotionHumanWalkSteps,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { WalkPace } from "./WalkPace";
import type { WalkPath } from "./WalkPath";
import type { runStance } from "./runStance";
import { walkFootStance } from "./walkFootStance";
import { walkRoot } from "./walkRoot";
import { walkStepFoot } from "./walkStepFoot";
import { walkStride } from "./walkStride";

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
  scope: walkStepsPelvis.IScope,
): walkStepsPelvis.IPelvis {
  const {
    input,
    body,
    start,
    placement,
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
    last,
    front,
    progress,
    along$,
    faced$,
  }: walkStepsPelvis.IScope = scope;
  // The pelvis: progression with smooth start and stop, sway and bob.
  // It stops over the closing pair of its travel, the footfall that first
  // reaches the arrival and the one that closes up to it; footfalls taken in
  // place after them (`extra`) turn a body already at rest, as an opening
  // turn does before its travel.
  const braking: number = Math.max(0, steps.length - 2 - (extra ?? 0));
  const firstLeft: number = steps.find(
    (s: walkStepFoot.IStep): boolean => s.side === "left",
  )!.heelStrike;
  // A flight gait's straight push is its stance's own (`runStance`).
  if (!inPlace)
    walkStepFoot.pushed(
      steps,
      start,
      yawAt,
      flight?.push ?? walkStepFoot.PUSH,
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
  const landing: number = walkFootStance.landing(T);
  const own: Record<AutoMovieHumanSide, walkStepFoot.IStep[]> = {
    left: steps.filter((s: walkStepFoot.IStep): boolean => s.side === "left"),
    right: steps.filter((s: walkStepFoot.IStep): boolean => s.side === "right"),
  };
  // A gait entered in stride swings the foot in the air from where it is (`walkStride`).
  function scheduled(
    side: AutoMovieHumanSide,
  ): (t: number) => IAutoMovieMotionHumanWalkFoot.IScheduled {
    return walkStepFoot.schedule(
      body,
      side,
      start[side],
      own[side],
      typical,
      raised,
      inPlace,
      walkStride.flying(input.entry, side, doubleFlight),
      landing,
    );
  }
  const schedules: Record<
    AutoMovieHumanSide,
    (t: number) => IAutoMovieMotionHumanWalkFoot.IScheduled
  > = { left: scheduled("left"), right: scheduled("right") };
  function foot(
    side: AutoMovieHumanSide,
    t: number,
  ): IAutoMovieMotionHumanWalkFoot.IScheduled {
    return schedules[side](t);
  }
  const { root, amount }: Pick<IAutoMovieMotionHumanWalkSteps.IPlan, Plan2> =
    inPlace
      ? {
          root: (): IAutoMovieVector3 => ({ ...placement }),
          amount: (): number => 0,
        }
      : walkRoot({
          body,
          start: input.entry.posture.root,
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
          heading: (s: number, point: IAutoMovieVector3): number =>
            facing === undefined ? along$(s) : faced$(point),
        });

  // Each foot's rocker hand-overs, the knots its stance pitch is solved at.
  const rockers: Record<AutoMovieHumanSide, number[]> = {
    left: walkStepFoot.rockers(own.left, typical, raised, inPlace, landing),
    right: walkStepFoot.rockers(own.right, typical, raised, inPlace, landing),
  };
  return { firstLeft, own, foot, root, amount, rockers };
}

/*
 * What a walk's feet and pelvis read and what they are.
 */
export namespace walkStepsPelvis {
  /*
   * What a walk plan schedules its feet and pelvis from.
   */
  export interface IScope {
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
     * The entered pelvis.
     */
    placement: IAutoMovieVector3;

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
    flight: runStance.IStance | undefined;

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
    steps: walkStepFoot.IStep[];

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
     * The last heel strike, seconds.
     */
    last: number;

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
    progress: (t: number) => number;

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
  export interface IPelvis {
    /*
     * The first left heel strike, seconds.
     */
    firstLeft: number;

    /*
     * Each foot's own footfalls.
     */
    own: Record<AutoMovieHumanSide, walkStepFoot.IStep[]>;

    /*
     * A foot's scheduled state at a second.
     * Parameter side: The foot.
     * Parameter t: Action seconds.
     * Returns: The scheduled state.
     */
    foot: (
      side: AutoMovieHumanSide,
      t: number,
    ) => IAutoMovieMotionHumanWalkFoot.IScheduled;

    /*
     * The pelvis path (`IAutoMovieMotionHumanWalkSteps.IPlan.root`).
     */
    root: IAutoMovieMotionHumanWalkSteps.IPlan["root"];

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
}

/*
 * The alternatives of `Plan2`'s site.
 */
type Plan2 = "root" | "amount";

/*
 * The record of `IPlanGaitBob`'s site.
 */
type IPlanGaitBob = { mean: number; amplitude: number };
