import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieMotionHumanWalkSteps,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { WalkPace } from "./WalkPace";
import { WalkPath } from "./WalkPath";
import { WalkTurn } from "./WalkTurn";
import { walkStepsFootprints } from "./walkStepsFootprints";
import { walkStepsPelvis } from "./walkStepsPelvis";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { walkStrideAirborne } from "./walkStride";
import { walkStrideFlight } from "./walkStride";
import { walkStridePace } from "./walkStride";
import { prepareWalkHeadingUncrossed } from "./walkHeading";
import { prepareWalkHeadingOpening } from "./walkHeading";
import { prepareWalkHeadingClosing } from "./walkHeading";
import { walkFootStanceLanding } from "./walkFootStance";
import { preparePlanRunStance } from "./runStance";
import { prepareWalkHeadingCapped } from "./walkHeading";
import { prepareWalkHeadingAbout } from "./walkHeading";
import { walkStepFootWindows } from "./walkStepFoot";
import type { IWalkStrideFlight } from "./walkStride";
import { WALK_REACH_TWIST } from "./walkReach";
import { WALK_HEADING_CLOSING } from "./walkHeading";
import { WALK_ROOT_LOADING } from "./walkRoot";
import { WALK_FOOT_STANCE_HEEL_SHARE } from "./walkFootStance";
import type { IRunStanceStance } from "./runStance";
import type { IWalkStepsFootprintsFootprints } from "./walkStepsFootprints";
import type { IWalkStepsPelvisPelvis } from "./walkStepsPelvis";
import { prepareHumanFramePoint } from "../../posture/internal/humanFramePoint";
import { prepareHumanFrameLocal } from "../../posture/internal/humanFrameLocal";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { STAND_TOE_OUT } from "./STAND_TOE_OUT";

/*
 * The footstep plan of a walk: footprints, their heel-strike and toe-off times,
 * each foot's scheduled stance, and the pelvis path, all as closed functions of
 * seconds.
 *
 * Footprints lie along the path from the feet's midpoint through the `via`
 * points to the destination, at least two steps whenever there is a way to go.
 * Each lies where the pelvis is `front` step periods after its heel strike, so
 * the footprints are one even step, at most `longest`, apart in full stride and
 * closer while the pelvis gathers and sheds its speed, and no landing is
 * further ahead of the pelvis than in full stride. Each is turned to the path's
 * heading averaged over one step so a corner is taken over a step, alternately
 * half a step width to either side (the gait's `width`, else `WIDTH`; a run
 * passes its swing share, mid-swing lift and vertical oscillation), the foot
 * behind stepping first and the last two ending at the body's rest separation,
 * facing `face` when given: the two footfalls before the closing pair turn a
 * third and two thirds of the way, a stepping turn, and the closing pair faces
 * the arrival; a run, whose long strides would land a turned footprint across
 * the body's midline, lands along its way and takes the turn at the arrival
 * in place, as a larger turn is taken (`walkStepsFootprints`). A walk setting
 * off away from the way it faces turns about over its first footfalls, each
 * foot turning no more per swing than in a standing turn and stepping round
 * the other foot (`walkHeading.around`), and a footprint leans its leg no
 * further than the ankle holds (`walkHeading`). The pelvis's heading follows the footprints (`WalkTurn`): at
 * each heel strike it faces midway between the two feet it stands on, so no
 * foot needs more hip rotation than the hip's range. `WalkPace` owns the
 * timing: each step's heel strike comes one step period after the previous; its
 * toe-off one swing (0.8 step periods, 40 % of a stride) before its heel
 * strike; the first toe-off comes after the gait's initiation. `walkFoot` owns
 * the rockers of each stance, toes-down by up to 55° at toe-off.
 *
 * With `facing` (`IAutoMovieMotionHumanWalkFacing.IFacing`), the footprints and the pelvis face it
 * while the footprints still lie along the path: a walk backward, aside or
 * round a target, the side offset taken across the facing.
 *
 * The plan's root is the unconstrained pelvis path; `walkReach` then makes
 * every foot goal reachable on the actual pelvis.
 */

/*
 * One footfall (walkStepFoot.IStep).
 */

/*
 * The chosen opening foot and any setup turn before forward travel.
 */
export interface IWalkStepsOpening {
  /*
   * The foot that takes the first step.
   */
  lead: AutoMovieHumanSide;

  /*
   * Number of opening steps taken before forward travel.
   */
  turning: number;

  /*
   * When the opening turn ends, on the stepping clock.
   */
  end: number;
}

/*
 * The step width of a gait that names none, hip heights: 0.1, about 9 cm,
 * inside the 7 to 12 cm of normal adult gait (Perry and Burnfield).
 */
export const WALK_STEPS_WIDTH: number = 0.1;
export interface IWalkStepsPlanResult extends Omit<
  IAutoMovieMotionHumanWalkSteps.IPlan,
  "foot" | "root"
> {
  opening: IWalkStepsOpening;
  rockers: Record<AutoMovieHumanSide, number[]>;
  walked: readonly number[];
  foot: IWalkStepsPelvisPelvis["foot"];
  root: IWalkStepsPelvisPelvis["root"];
}

/*
 * Plan the footsteps of a walk.
 * Parameter input: The body, its entry state, the destination, the speed, the
 * longest step and the period law.
 * Parameter opening: The fixed opening of a timed trajectory when refitting its
 * arrival.
 * Parameter filmTravel: The same travel measured directly on the film clock,
 * where the fitted clock places its opening.
 * Returns: The plan.
 */
export function planWalkSteps(
  input: IAutoMovieMotionHumanWalkSteps.IInput,
  opening?: IWalkStepsOpening,
  filmTravel?: (film: number) => number,
  requested?: AutoMovieHumanSide,
): IWalkStepsPlanResult {
  const facing: IAutoMovieMotionHumanWalkFacing.IFacing | undefined =
    input.facing;
  const body: IAutoMovieMotionHumanBody = input.body;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const l: number = m.hipHeight;
  const yaw0: number = input.entry.posture.yaw;
  function flatten({
    ankle,
    rotation,
  }: IAutoMovieMotionHumanFoot.IPlacement): IAutoMovieMotionHumanFoot.IPlacement {
    return {
      ankle: { ...ankle, y: m.ankleHeight },
      rotation: HumanFootRotation(humanFootHeading(rotation), 0),
    };
  }
  const start: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanFoot.IPlacement
  > = {
    left: flatten(input.entry.feet.left),
    right: flatten(input.entry.feet.right),
  };
  const S: IAutoMovieVector3 = {
    x: (start.left.ankle.x + start.right.ankle.x) / 2,
    y: 0,
    z: (start.left.ankle.z + start.right.ankle.z) / 2,
  };
  const placement: IAutoMovieVector3 = input.entry.posture.root;
  const faces: (rest: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFramePoint({ origin: { x: 0, y: 0, z: 0 }, yaw: yaw0 });
  function floorOf(
    goal: IAutoMovieVector3,
    rest: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const offset: IAutoMovieVector3 = faces(rest);
    return { x: goal.x - offset.x, y: 0, z: goal.z - offset.z };
  }
  const { limbs }: IAutoMovieMotionHumanWalkSteps.IInput["entry"]["posture"] =
    input.entry.posture;
  const leftFloor: IAutoMovieVector3 = floorOf(
    limbs.leftLeg?.point ?? start.left.ankle,
    body.rest[AutoMovieEngineBoneIndex.leftFoot]!,
  );
  const rightFloor: IAutoMovieVector3 = floorOf(
    limbs.rightLeg?.point ?? start.right.ankle,
    body.rest[AutoMovieEngineBoneIndex.rightFoot]!,
  );
  const roundoff: number =
    Math.sqrt(Number.EPSILON) *
    Math.max(body.measure.stature, Math.hypot(placement.x, placement.z));
  const inPlace: boolean =
    (input.swing ?? 0.8) <= 1 &&
    input.face !== undefined &&
    facing === undefined &&
    (input.via?.length ?? 0) === 0 &&
    ((input.to.x === placement.x && input.to.z === placement.z) ||
      // Feet whose middle already stands on the destination, to the film's
      // site bound, only turn: a path of a few millimetres has no way to
      // face. Navigation's goal checker latches the arrival within a
      // tolerance the same way and then turns in place (ros-navigation
      // navigation2, nav2_controller/plugins/simple_goal_checker.cpp).
      Math.hypot(input.to.x - S.x, input.to.z - S.z) <=
        AutoMovieEngineFilmTolerance.SITE ||
      // The scene places a standing body by its footprint datum; the
      // quiet alignment can translate the pelvis relative to that datum.
      Math.hypot(
        input.to.x - (leftFloor.x + rightFloor.x) / 2,
        input.to.z - (leftFloor.z + rightFloor.z) / 2,
      ) <= roundoff);
  const path: WalkPath = new WalkPath(
    (inPlace ? [S, S] : [S, ...(input.via ?? []), input.to]).map(
      (p: IAutoMovieVector3): IAutoMovieVector3 => ({ x: p.x, y: 0, z: p.z }),
    ),
  );
  const D: number = path.length;
  // A flight gait's contact rolls from the heel to the ball, or stays on
  // the ball of a foot whose heel is held up; the middle of that way lies
  // ahead of the ankle.
  const raised: number = input.gait?.heels ?? 0;
  const ball: number = prepareHumanFootOffset(body, "left", "mtp")().z;
  const rolled: number =
    raised > 0
      ? ball
      : (prepareHumanFootOffset(body, "left", "heel")().z + ball) / 2;
  // A gait entered moving (a run out of a hurdle clearance) keeps the
  // pelvis's horizontal speed along the way's opening direction.
  const ahead: IAutoMovieVector3 = path.at(Math.min(D, WalkPace.FLOOR));
  const reach: number = Math.hypot(ahead.x - S.x, ahead.z - S.z);
  const entrySpeed: number =
    reach > 0
      ? Math.max(
          0,
          (input.entry.velocity.linear.x * (ahead.x - S.x) +
            input.entry.velocity.linear.z * (ahead.z - S.z)) /
            reach,
        )
      : 0;
  // A foot entered in the air while the other stands is entered in stride (`walkStride`).
  const airborne: AutoMovieHumanSide | undefined = walkStrideAirborne(
    input.entry,
  );
  const inherited: IWalkStrideFlight | undefined = walkStrideFlight(
    input.entry,
  );
  const pace: WalkPace = walkStridePace(
    {
      ...input,
      distance: D,
      ratio: input.swing ?? 0.8,
      ...(input.gait?.called === true ? { called: true } : {}),
      lead: rolled,
      entrySpeed,
    },
    input.longest,
    input.entry,
    reach > 0
      ? { x: (ahead.x - S.x) / reach, y: 0, z: (ahead.z - S.z) / reach }
      : undefined,
    inherited,
  );
  const delta: number = D / pace.steps;
  const still: boolean = D < 1e-6;
  const headingAt: (s: number) => number = path.prepareHeading(delta / 2);
  const heading: number = still ? yaw0 : unwrap(headingAt(0), yaw0);
  const along$: (s: number) => number = still
    ? (): number => heading
    : prepareAlong(headingAt, heading);
  // The heading faced at a floor point, nearest the starting heading.
  // Callers read it only with a facing; without one it keeps that heading.
  const faced$: (point: IAutoMovieVector3) => number =
    facing === undefined ? (): number => yaw0 : prepareFaced(facing, yaw0);
  const ending: number =
    facing === undefined
      ? unwrap(input.face ?? (still ? heading : headingAt(D)), along$(D))
      : unwrap(input.face ?? faced$(path.at(D)), yaw0);
  const local: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFrameLocal({ origin: S, yaw: heading });
  const half: number = ((input.gait?.width ?? WALK_STEPS_WIDTH) / 2) * l;
  const leftRest: number = Math.abs(
    body.rest[AutoMovieEngineBoneIndex.leftFoot]!.x,
  );
  const rightRest: number = Math.abs(
    body.rest[AutoMovieEngineBoneIndex.rightFoot]!.x,
  );
  const hipWidth: Record<AutoMovieHumanSide, number> = {
    left: Math.abs(body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!.x),
    right: Math.abs(body.rest[AutoMovieEngineBoneIndex.rightUpperLeg]!.x),
  };
  function rest(side: AutoMovieHumanSide): number {
    return side === "left" ? leftRest : rightRest;
  }
  const T: number = pace.period;
  const swing: number = pace.swing;
  const first: number = pace.first;
  // A walk setting off further from its facing than a foot turns in a
  // swing first turns about in place, and the pelvis sets off after those
  // footfalls at the same cadence (`walkHeading.opening`).
  const facings: Record<AutoMovieHumanSide, number> = {
    left: humanFootHeading(start.left.rotation) - STAND_TOE_OUT,
    right: humanFootHeading(start.right.rotation) + STAND_TOE_OUT,
  };
  // The foot behind sets off, unless its first footprint would cross the
  // standing foot (`walkHeading.uncrossed`): then the inside foot steps
  // first and the walk turns in place before it sets off.
  const behind: AutoMovieHumanSide =
    local(start.left.ankle).z < local(start.right.ankle).z - 1e-6
      ? "left"
      : "right";
  const firstSwing: AutoMovieHumanSide = requested ?? behind;
  const lead: AutoMovieHumanSide =
    inherited?.side ??
    opening?.lead ??
    airborne ??
    (inPlace
      ? (requested ?? (ending >= yaw0 ? "left" : "right"))
      : prepareWalkHeadingUncrossed(half)(
          firstSwing,
          { left: start.left.ankle, right: start.right.ankle },
          facings,
          path.at(Math.min(D, pace.progress(first + swing + pace.front * T))),
          heading,
        ));
  if (requested !== undefined && lead !== requested)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "lead",
      value: requested,
      feasible: { kind: "alternatives", values: [lead] },
      reason: "the requested first footprint crosses the supporting foot",
      fix: "lead with the other foot or change the opening heading",
    });
  const turning: number =
    (inherited === undefined ? opening?.turning : 0) ??
    (facing === undefined
      ? prepareWalkHeadingOpening(WALK_REACH_TWIST)(
          heading,
          lead,
          facings,
          yaw0,
          !inPlace && lead !== behind,
        )
      : 0);
  // In a step turn the turning foot moves first, then the other replaces
  // it at the new heading (Hase and Stein 1999). Adjacent flat footprints
  // differ by at most one hip's usable twist after both feet's toe-out,
  // so a support need not spin to make the next step; a gait that turns by
  // shorter steps takes its share of that.
  const turnStep: number =
    (WALK_REACH_TWIST - STAND_TOE_OUT) * (input.gait?.turn ?? 1);
  const arrival: number =
    inPlace || facing !== undefined ? 0 : ending - along$(D);
  // A flight gait lands each footprint `front` strides ahead of its
  // pelvis (`WalkPace`), so a pelvis turned by an angle off its way puts
  // the landing that far times the angle's sine across the body's midline,
  // past the footprint's own lateral offset (`half`) once the angle
  // exceeds `asin(half / (front stride))`, some 7 degrees at a run's
  // stride: the landing leg then reaches across the trailing one and the
  // thighs cross. An arrival turned over the closing footfalls turns the
  // pelvis by five sixths of it at the closing pair's long step, so a run
  // whose arrival exceeds that bound lands along its way and turns at the
  // arrival, in place, by as many step turns as the turn needs, as a
  // runner stops before squaring up.
  const stridden: number = pace.front * pace.stride;
  const flightTurn: boolean =
    input.travel === undefined &&
    swing > T &&
    (Math.abs(arrival) * 5) / 6 >
      (Math.asin(Math.min(1, half / Math.max(stridden, half))) * 180) / Math.PI;
  const closing: number = flightTurn
    ? Math.ceil(Math.abs(arrival) / turnStep)
    : prepareWalkHeadingClosing(turnStep)(arrival);

  // Each of the two travelling footfalls before the closing pair can take
  // one supported turn. A larger rotation needs steps around the standing
  // foot at arrival to keep the closing pair from crossing. A station
  // sets its own travel clock.
  const turnAtArrival: boolean =
    flightTurn ||
    closing > WALK_HEADING_CLOSING ||
    (input.travel === undefined &&
      swing < T &&
      Math.abs(arrival) > (WALK_HEADING_CLOSING - 1) * turnStep);

  // A walk facing off its entry turns by at most one step turn per footfall.
  const extra: number =
    facing !== undefined
      ? Math.max(
          0,
          Math.ceil(Math.abs(ending - yaw0) / turnStep) - pace.steps - turning,
        )
      : turnAtArrival
        ? closing
        : 0;
  const n: number = inPlace
    ? Math.max(1, Math.ceil(Math.abs(ending - yaw0) / turnStep))
    : pace.steps + turning + extra;
  const lag: number = turning * T;
  const last: number = inPlace
    ? first + swing + n * T
    : pace.last + lag + extra * T;
  const front: number = pace.front;
  // The stop is made over the final step (`walkRoot`): the take arrives
  // once the closing foot has accepted the weight, its loading response
  // (`walkRoot.LOADING`), and, in a gait on the balls of the feet, whose
  // closing stance lands heel first, its heel rocker has rolled it flat
  // (`walkFootStance.landing`), whichever is later.
  const duration: number =
    last +
    Math.max(
      WALK_ROOT_LOADING * 2 * T,
      raised > 0 ? WALK_FOOT_STANCE_HEEL_SHARE * walkFootStanceLanding(T) : 0,
    );
  const progress: (t: number, film?: number) => number =
    filmTravel === undefined
      ? (t: number): number => pace.progress(t - lag)
      : prepareTimedProgress(pace, D, lag, filmTravel);
  const flight: IRunStanceStance | undefined =
    swing > T
      ? preparePlanRunStance(body)({
          stride: pace.stride,
          share: swing / T,
          front,
          lead: rolled,
          heels: raised,
        })
      : undefined;

  // A footprint lies where the pelvis is `front` periods after its heel
  // strike, one cruising step from the last in full stride and closer in
  // the ramps, so a landing is never further ahead of the pelvis than in
  // full stride; the closing pair lies at the destination.
  function place(j: number): number {
    return j >= n
      ? D
      : Math.min(D, progress(first + swing + (j - 1) * T + front * T));
  }

  // The `closing` footfalls turn by equal shares, a third and two thirds
  // for an ordinary arrival; the pair faces the arrival. A walk that sets off away from its facing turns
  // about over its first footfalls, each foot as far as a swing turns it.
  const capped: ReturnType<typeof prepareWalkHeadingCapped> =
    prepareWalkHeadingCapped(yaw0);
  const asked: number[] = Array.from(
    { length: n + 1 },
    (_: unknown, i: number): number => {
      const d: number = place(i + 1);
      if (inPlace) return yaw0 + (ending - yaw0) * Math.min(1, (i + 1) / n);
      if (facing !== undefined)
        return capped(
          i >= n - 1 ? ending : faced$(path.at(d)),
          turnStep * (i + 1),
        );
      if (i >= n - 1) return ending;
      const along: number = along$(d);
      return i >= n - closing
        ? along + ((ending - along) * (i - n + closing + 1)) / closing
        : along;
    },
  );
  const towards: number[] =
    inPlace || facing !== undefined
      ? asked
      : prepareWalkHeadingAbout(2)(asked, lead, facings, yaw0);
  function towardAt(j: number): number {
    return towards[j - 1]!;
  }

  const { steps, knots, walked }: IWalkStepsFootprintsFootprints =
    walkStepsFootprints({
      body,
      m,
      path,
      facing,
      inPlace,
      airborne,
      doubleFlight: inherited !== undefined,
      landing: inherited?.landing,
      yaw0,
      lead,
      n,
      turning,
      extra,
      first,
      swing,
      T,
      half,
      hipWidth,
      rest,
      place,
      progress,
      along$,
      towardAt,
      entered: start,
    });
  const turn: WalkTurn = new WalkTurn(knots);
  function yawAt(t: number): number {
    return turn.at(t);
  }
  const { events, stances }: ReturnType<typeof walkStepFootWindows> =
    walkStepFootWindows(steps, last, duration);

  const {
    firstLeft,
    own,
    foot,
    root,
    amount,
    rockers,
  }: IWalkStepsPelvisPelvis = walkStepsPelvis({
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
    doubleFlight: inherited !== undefined,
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
  });
  return {
    end: duration,
    opening: { lead, turning, end: lag },
    events,
    stances,
    root,
    yaw: yawAt,
    // The stride's phase, a quarter at the first left heel strike, where
    // `sin(2 pi phase)` peaks: the arms are swung furthest, opposite the
    // legs, as the left leg lands ahead.
    phase: preparePhase(firstLeft, 2 * T),
    amount,
    foot,
    inPlace,
    lastLanding: {
      left: own.left.at(-1)?.heelStrike ?? -Infinity,
      right: own.right.at(-1)?.heelStrike ?? -Infinity,
    },
    rockers,
    walked,
  };
}

/** Read station progress using the paired film second when it is available. */
function prepareTimedProgress(
  pace: WalkPace,
  distance: number,
  lag: number,
  travel: (film: number) => number,
): (t: number, film?: number) => number {
  const start: number = pace.progress(0);
  return (t: number, film?: number): number => {
    const local: number = t - lag;
    if (local >= pace.last) return distance;
    if (local <= 0) return start;
    return film === undefined
      ? pace.progress(local)
      : distance * Math.min(1, travel(film));
  };
}

/*
 * The stride's phase, a quarter at the first left heel strike.
 */
function preparePhase(
  firstLeft: number,
  stride: number,
): (t: number) => number {
  return (t: number): number => (t - firstLeft) / stride + 0.25;
}

/*
 * The equivalent of an angle nearest a reference heading, so the headings
 * read along the path never jump by a full turn between footprints.
 */
function unwrap(angle: number, near: number): number {
  return near + AutoMovieEngineMath.wrapDegrees(angle - near);
}

/*
 * The path's heading at a distance, nearest the starting heading.
 */
function prepareAlong(
  headingAt: (s: number) => number,
  heading: number,
): (s: number) => number {
  return (s: number): number => unwrap(headingAt(s), heading);
}

/*
 * The heading faced at a floor point, nearest the starting heading.
 */
function prepareFaced(
  facing: IAutoMovieMotionHumanWalkFacing.IFacing,
  yaw: number,
): (point: IAutoMovieVector3) => number {
  if (facing.type === "yaw") {
    const faced: number = unwrap(facing.yaw, yaw);
    return (): number => faced;
  }
  const { toward }: typeof facing = facing;
  const turn: number = facing.turn ?? 0;
  return ({ x, z }: IAutoMovieVector3): number =>
    unwrap(
      (Math.atan2(toward.x - x, toward.z - z) * 180) / Math.PI + turn,
      yaw,
    );
}
