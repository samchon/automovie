import type { IHumanArmPlannedInstant } from "./IHumanArmPlannedInstant";
import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";
import { HumanArmClearance } from "../../posture/internal/HumanArmClearance";
import type { HumanArmTrajectory } from "../../posture/internal/HumanArmTrajectory";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareHumanArmAnglesAngles } from "./AutoMovieMotionHumanArmAngles";
import { prepareHumanArmObservationLongest } from "./humanArmObservationLongest";
import { HUMAN_ARM_PLANNED_STEP } from "./HUMAN_ARM_PLANNED_STEP";
import { prepareHumanArmPlayedGrasp } from "./humanArmPlayedGrasp";
import { prepareHumanArmPlayed } from "./prepareHumanArmPlayed";
import { prepareAimHumanArms } from "./aimHumanArms";
import {
  type IMotionHumanArmBaseArm,
  motionHumanArmBase,
} from "./motionHumanArmBase";
import { prepareFitHumanLimb } from "../../posture/internal/fitHumanLimb";
import type { IHumanArmPlannedAtResult } from "./IHumanArmPlannedAtResult";
import type { IHumanArmPlannedReadEntry } from "./IHumanArmPlannedReadEntry";
import type { IHumanArmPlannedReads } from "./IHumanArmPlannedReads";
import type { IHumanArmPlannedReadsArm } from "./IHumanArmPlannedReadsArm";
import type { IHumanArmPlannedReadsScope } from "./IHumanArmPlannedReadsScope";

/*
 * The readings of an arms' plan (`AutoMovieMotionHumanArmPlanned.planned`),
 * each made once per exact instant however often the plan and its refinement
 * ask: the posture so far with the planned arms left out and its pose, each
 * arm's goal as the plan perceives it, each arm's own fit there, the reach's
 * and the return's longest probe arc, and the base each arm is read against
 * with the finger state of each planned hand, read from the plan's body, span,
 * arms, prefix posture and borrowed readers.
 * Parameter scope: What the plan builds its readings from.
 * Returns: The readings.
 */
export function motionHumanArmPlannedReads(
  scope: IHumanArmPlannedReadsScope,
): IHumanArmPlannedReads {
  const {
    body,
    span,
    arms: members,
    before,
    projection,
  }: IHumanArmPlannedReadsScope = scope;
  const carries: readonly IAutoMovieMotionHumanArmPlanned.IPlanned[] =
    members.map(
      ({ carry }: IHumanArmPlannedReadsArm): IAutoMovieMotionHumanArmPlanned.IPlanned =>
        carry,
    );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  // A posture with the planned arms left out.
  const without: (
    p: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture = prepareWithout(
    carries.map(
      (c: IAutoMovieMotionHumanArmPlanned.IPlanned): AutoMovieHumanSide =>
        c.side,
    ),
  );
  const aims: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    projection: IAutoMovieMotionHumanPosture.Projection,
  ) => IAutoMovieHumanLimbGoal[] = prepareAimHumanArms(carries);

  // Each instant's posture so far and its pose with the planned arms left
  // out, the base each arm is read against, and each arm's goal there as
  // the plan perceives it, each read once however often the plan and its
  // refinement ask (each arm's goals by aimHumanArms, with the posture).
  const read: IHumanArmPlannedReadEntry[] = scope.known ?? [];
  const instants: IHumanArmPlannedInstant[] = [];
  function instant(t: number): IHumanArmPlannedInstant {
    const known: IHumanArmPlannedInstant | undefined = instants.find(
      ({ time }: IHumanArmPlannedInstant): boolean => time === t,
    );
    if (known !== undefined) return known;
    const made: IHumanArmPlannedInstant = { time: t, fits: [] };
    instants.push(made);
    return made;
  }
  // The instant resolved last and its limbs' seeds: an instant within a
  // frame of it continues those fits instead of sweeping every swivel
  // again, the frame-to-frame coherence an animation system's IK keeps
  // (Aristidou et al. 2018, "Inverse kinematics techniques in computer
  // graphics: a survey", Comput. Graph. Forum 37:35, section 7; the
  // feasible swivel nearest the previous one, Tolani, Goswami and Badler
  // 2000, section 3.2.4). An instant farther from it is solved cold.
  let latest: ILatest | undefined;
  function at(t: number): IHumanArmPlannedAtResult {
    let found: IHumanArmPlannedReadEntry | undefined = read.find(
      ({ time }: IHumanArmPlannedReadEntry): boolean => time === t,
    );
    if (found === undefined) {
      const posture: IAutoMovieMotionHumanPosture = before(
        t,
        undefined,
        projection,
      );
      const near: IAutoMovieMotionHumanResolveHumanPosture.INear =
        latest !== undefined && Math.abs(t - latest.time) <= CONTINUED
          ? continuing(latest.seeds)
          : {};
      const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        resolve(without(posture), { near });
      found = {
        time: t,
        posture,
        pose: solved.pose,
        goals: aims(posture, t, projection),
      };
      latest = { time: t, seeds: solved.seeds };
      read.push(found);
    }
    return found;
  }
  // A goal family read at the values the planner chose for its key.
  const choice: IHumanArmPlannedReadsScope["choice"] = scope.choice;
  // Arm `a`'s goal at second `t`: the goal solved with the instant's
  // posture, its family read at the chosen values.
  function aimed(a: number): (t: number) => IAutoMovieHumanLimbGoal {
    if (choice === undefined)
      return (t: number): IAutoMovieHumanLimbGoal => at(t).goals[a]!;
    return (t: number): IAutoMovieHumanLimbGoal => {
      const goal: IAutoMovieHumanLimbGoal = at(t).goals[a]!;
      const family: IAutoMovieHumanLimbGoal.IFamily | undefined = goal.family;
      if (family === undefined) return goal;
      const place: number = members[a]!.place;
      const values: readonly number[] | undefined =
        place < 0 ? undefined : choice.values[place];
      return values === undefined ? goal : family.at(values);
    };
  }
  const arms: readonly IArm[] = carries.map(prepareArm);

  // What each arm's readings take of the plan alone.
  function prepareArm(
    c: IAutoMovieMotionHumanArmPlanned.IPlanned,
    a: number,
  ): IArm {
    const left: boolean = c.side === "left";
    const limb: "leftArm" | "rightArm" = left ? "leftArm" : "rightArm";
    const goal: (t: number) => IAutoMovieHumanLimbGoal = aimed(a);
    const angles: (
      pose: IAutoMoviePose,
    ) => IAutoMovieMotionHumanArmAngles.IAngles =
      prepareHumanArmAnglesAngles(c.side);
    // One planned arm stands alone on the base already resolved without
    // it: the rest of the body is that base's, so only the arm is fitted
    // (the limbs fit in order and nothing reads an arm fitted last).
    // Two planned arms neither of which rides the other are each the
    // same: the posture solve of one arm's goal, where the posture so
    // far gives the other planned arm no goal, fits that one arm on the
    // very base with the other arm as placed (`refitHumanPosture`). A
    // riding pair, or a posture that already aims the other arm, keeps
    // the posture solve.
    const only: boolean = carries.length === 1;
    const apart: boolean =
      carries.length === 2 &&
      carries.every(
        (o: IAutoMovieMotionHumanArmPlanned.IPlanned): boolean =>
          o.on === undefined,
      );
    const others: readonly ("leftArm" | "rightArm")[] = carries
      .filter(
        (o: IAutoMovieMotionHumanArmPlanned.IPlanned): boolean => o !== c,
      )
      .map(
        (
          o: IAutoMovieMotionHumanArmPlanned.IPlanned,
        ): "leftArm" | "rightArm" =>
          o.side === "left" ? "leftArm" : "rightArm",
      );
    const both: readonly AutoMovieHumanSide[] = ["left", "right"];
    const other: readonly AutoMovieHumanSide[] = [left ? "right" : "left"];
    const fitLimb: ReturnType<typeof prepareFitHumanLimb> =
      prepareFitHumanLimb(body, limb);
    function fit(t: number): IAutoMoviePose {
      const p: IAutoMovieMotionHumanPosture = at(t).posture;
      if (only) return fitLimb(at(t).pose, goal(t), both).pose;
      if (
        apart &&
        others.every(
          (o: "leftArm" | "rightArm"): boolean => p.limbs[o] === undefined,
        )
      )
        return fitLimb(at(t).pose, goal(t), other).pose;
      const laid: IAutoMovieHumanLimbGoal = goal(t);
      return resolve({
        ...p,
        limbs: left
          ? { ...p.limbs, leftArm: laid }
          : { ...p.limbs, rightArm: laid },
      }).pose;
    }
    const fingers: IAutoMovieMotionHumanPosture["joints"] | undefined =
      c.rest.fingers;
    const own: IAutoMovieMotionHumanArmPlanned.ISpan = c.span ?? span;
    const held: (t: number) => boolean = holding(c);
    return {
      goal,
      held,
      weight: (t: number): number => c.weight(t),
      rest: c.rest,
      back: c.back ?? c.rest,
      alone: prepareWithout([c.side]),
      longest: prepareHumanArmObservationLongest(body, c.side),
      grasp: prepareHumanArmPlayedGrasp(body, c.side),
      fingered: HumanArmClearance.prepareFingered(c.side),
      fingers: fingers ?? {},
      // Whether an arm is on its reach from the rest it enters with at a
      // second, that rest carrying the entry pose's fingers: from the span's
      // first instant until its hold. A hold from the first instant already
      // has the hand on its site, shaped by it.
      reaching:
        fingers === undefined || Object.keys(fingers).length === 0
          ? (): boolean => false
          : (t: number): boolean =>
              t >= span.start - 1e-9 && !held(t) && t < own.ready,
      // Travel and the initial guess share only completed fits of the same
      // cached endpoint inputs.
      fitted: (t: number): IAutoMovieMotionHumanArmAngles.IAngles => {
        const known: IAutoMovieMotionHumanArmAngles.IAngles | undefined =
          instant(t).fits[a];
        if (known !== undefined) return known;
        const found: IAutoMovieMotionHumanArmAngles.IAngles = angles(fit(t));
        instant(t).fits[a] = found;
        return found;
      },
    };
  }
  function travel(sign: -1 | 1): (t: number) => number {
    const only: boolean = carries.length === 1;
    const ends: readonly IAutoMovieMotionHumanArmAngles.IAngles[] = arms.map(
      (arm: IArm): IAutoMovieMotionHumanArmAngles.IAngles =>
        sign === 1 ? arm.rest : arm.back,
    );
    return (t: number): number => {
      const p: IAutoMovieMotionHumanPosture = at(t).posture;
      return arms.reduce((longest: number, arm: IArm, a: number): number => {
        const fit: IAutoMovieMotionHumanArmAngles.IAngles = arm.fitted(t);
        // The longest probe arc of the blend, read on the base without this
        // arm: the planner's own where it plans one arm, solved here for two.
        const base: IAutoMoviePose = only
          ? at(t).pose
          : resolve(arm.alone(p)).pose;
        return Math.max(longest, arm.longest(base, ends[a]!, fit));
      }, 0);
    };
  }

  // Each instant's base, one record however often the refinement reads it,
  // so the frames built on it are built once (`HumanArmFrame.of`).
  // Each instant's finger state of each planned hand, set as its base is
  // built: the hand is read by it there and shown with it
  // (`AutoMovieMotionHumanArmPlayed`), shaped from the entry pose's own
  // fingers over the reach.
  function base(t: number): HumanArmTrajectory.IProblem["bases"][number] {
    let found: HumanArmTrajectory.IProblem["bases"][number] | undefined =
      instant(t).base;
    if (found === undefined) {
      const goals: IAutoMovieHumanLimbGoal[] = arms.map(
        (arm: IArm): IAutoMovieHumanLimbGoal => arm.goal(t),
      );
      // On the reach the hand is shaped during its transport, by the arm's
      // own weight (`IAutoMovieMotionHumanArmCarry.ICarry`, Jeannerod 1984):
      // from the fingers of the rest it enters with (weight 0, read off the
      // displayed entry pose, the predecessor's hand) to the hand this action
      // shapes (weight 1). So the entry check, the first frame and the played
      // digits read the hand on screen at the cut, and the fingers do not
      // snap to the action's hand a frame later.
      const shaped: IAutoMovieMotionHumanPosture["joints"][] = arms.map(
        (arm: IArm): IAutoMovieMotionHumanPosture["joints"] =>
          arm.grasp(
            at(t).pose,
            at(t).posture,
            (): IAutoMovieMotionHumanArmAngles.IAngles => arm.fitted(t),
          ),
      );
      const states: IAutoMovieMotionHumanPosture["joints"][] = arms.map(
        (arm: IArm, a: number): IAutoMovieMotionHumanPosture["joints"] =>
          arm.reaching(t)
            ? prepareHumanArmPlayed(
                [0, 1],
                [arm.fingers, shaped[a]!],
              )(arm.weight(t))
            : shaped[a]!,
      );
      instant(t).fingers = states;
      // On the hold the hand lies on what its goal lays it on: those
      // segments are its contact there, and obstacles on the way. What no
      // human body carries (a prop, an animal) is kept clear of too.
      found = motionHumanArmBase(
        arms.reduce(
          (pose: IAutoMoviePose, arm: IArm, a: number): IAutoMoviePose =>
            arm.fingered(pose, states[a]!),
          at(t).pose,
        ),
        arms.map((arm: IArm, a: number): IMotionHumanArmBaseArm => ({
          goal: goals[a]!,
          holding: arm.held(t),
        })),
      );
      // The speed bound reads the fingertip of the hand the action shapes, not
      // the fingers' change of shape the blend shows: no arm joint makes that
      // change, so the arm is not slowed for it (`IBase.tip`).
      if (arms.some((arm: IArm): boolean => arm.reaching(t))) {
        const tip: IAutoMoviePose = arms.reduce(
          (pose: IAutoMoviePose, arm: IArm, a: number): IAutoMoviePose =>
            arm.fingered(pose, shaped[a]!),
          at(t).pose,
        );
        const own: HumanArmTrajectory.IProblem["bases"][number] = found;
        found = {
          ...own,
          tip,
          ...(own.arms === undefined
            ? {}
            : {
                arms: own.arms.map(
                  (
                    arm: HumanArmTrajectory.IProblem["bases"][number],
                  ): HumanArmTrajectory.IProblem["bases"][number] => ({
                    ...arm,
                    tip,
                  }),
                ),
              }),
        };
      }
      instant(t).base = found;
    }
    return found;
  }
  // Each arm holds over its own span where it states one (a hold handed
  // from one hand to the other), the group's otherwise.
  function holding(
    c: IAutoMovieMotionHumanArmPlanned.IPlanned,
  ): (t: number) => boolean {
    const own: IAutoMovieMotionHumanArmPlanned.ISpan = c.span ?? span;
    const start: number = own.ready - 1e-9;
    const end: number = own.relax + 1e-9;
    return (t: number): boolean => t >= start && t <= end;
  }
  return {
    without,
    read,
    at,
    aimed,
    fitted: (a: number): ((t: number) => IAutoMovieMotionHumanArmAngles.IAngles) =>
      arms[a]!.fitted,
    travel,
    instants,
    base,
    holding,
  };
}

/*
 * The spacing of the trajectory's waypoints, seconds at most: the frame grid
 * (`AutoMovieMotionHumanArmTrajectory.STEP`).
 */
const STEP: number = HUMAN_ARM_PLANNED_STEP;

/*
 * How far from the instant resolved last an instant's base continues its fits,
 * seconds: a frame of the grid and a half, so the next frame does and a
 * refinement's far instant does not.
 */
const CONTINUED: number = 1.5 * STEP;

/*
 * One planned arm's readers.
 */
interface IArm {
  /*
   * Its goal.
   */
  goal: (t: number) => IAutoMovieHumanLimbGoal;

  /*
   * Whether it holds.
   */
  held: (t: number) => boolean;

  /*
   * Whether it reaches from its entry's fingers.
   */
  reaching: (t: number) => boolean;

  /*
   * How far it has reached.
   */
  weight: (t: number) => number;

  /*
   * The angles it leaves from.
   */
  rest: IAutoMovieMotionHumanArmAngles.IAngles;

  /*
   * The angles it returns to.
   */
  back: IAutoMovieMotionHumanArmAngles.IAngles;

  /*
   * A posture without this arm's goal.
   */
  alone: (p: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture;

  /*
   * The longest probe arc of its blend.
   */
  longest: ReturnType<typeof prepareHumanArmObservationLongest>;

  /*
   * The hand's fingers as the action shapes them.
   */
  grasp: ReturnType<typeof prepareHumanArmPlayedGrasp>;

  /*
   * A pose with the hand's fingers given.
   */
  fingered: ReturnType<typeof HumanArmClearance.prepareFingered>;

  /*
   * The fingers of the rest it leaves from.
   */
  fingers: IAutoMovieMotionHumanPosture["joints"];

  /*
   * Its own fit of its goal.
   */
  fitted: (t: number) => IAutoMovieMotionHumanArmAngles.IAngles;
}

/*
 * A posture with the named arms left out, the posture itself where it gives
 * none of them a goal.
 */
function prepareWithout(
  sides: readonly AutoMovieHumanSide[],
): (p: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const left: boolean = sides.includes("left");
  const right: boolean = sides.includes("right");
  return (p: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture => {
    const { leftArm, ...unleft } = p.limbs;
    const noLeft: boolean = !left || leftArm === undefined;
    const noRight: boolean = !right || p.limbs.rightArm === undefined;
    if (noLeft && noRight) return p;
    const kept: IAutoMovieMotionHumanPosture["limbs"] = left ? unleft : p.limbs;
    if (!right) return { ...p, limbs: kept };
    const { rightArm, ...limbs } = kept;
    return { ...p, limbs };
  };
}

/*
 * The instant whose base was resolved last and the seed each of its limbs' fits
 * chose.
 */
interface ILatest {
  /*
   * Its second.
   */
  time: number;

  /*
   * Each fitted limb's seed there.
   */
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];
}

/*
 * Each limb's fit a frame away continued from its seed, refined to the cold
 * sweep's own resolution; a limb with no seed is solved cold.
 */
function continuing(
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"],
): IAutoMovieMotionHumanResolveHumanPosture.INear {
  const out: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>> = {};
  for (const [limb, seed] of Object.entries(seeds) as [
    AutoMovieHumanLimb,
    IAutoMovieSwivelSeed | null | undefined,
  ][])
    if (seed !== null && seed !== undefined)
      out[limb] = {
        ...seed,
        tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
      };
  return out;
}
