import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareFingeredHumanArmClearance } from "../arm-clearance/HumanArmClearance";
import { prepareHumanArmPlayedGrasp } from "../arm-contact-playback/prepareHumanArmPlayedGrasp";
import type { IMotionHumanArmBaseArm } from "../arm-motion-phrases/IMotionHumanArmBaseArm";
import { motionHumanArmBase } from "../arm-motion-phrases/motionHumanArmBase";
import { prepareHumanArmObservationLongest } from "../arm-observation/prepareHumanArmObservationLongest";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareAimHumanArms } from "../arm-targeting/prepareAimHumanArms";
import type { IProblem as IHumanArmTrajectoryProblem } from "../arm-trajectory/human-arm-trajectory/IProblem";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import type { IHumanArmPlanConstants } from "./IHumanArmPlanConstants";
import type { IHumanArmPlannedAtResult } from "./IHumanArmPlannedAtResult";
import type { IHumanArmPlannedInstant } from "./IHumanArmPlannedInstant";
import type { IHumanArmPlannedReadEntry } from "./IHumanArmPlannedReadEntry";
import type { IHumanArmPlannedReads } from "./IHumanArmPlannedReads";
import type { IHumanArmPlannedReadsArm } from "./IHumanArmPlannedReadsArm";
import type { IHumanArmPlannedReadsScope } from "./IHumanArmPlannedReadsScope";
import { blendHumanArmDigits } from "./blendHumanArmDigits";
import { prepareProjectHumanLimb } from "./prepareProjectHumanLimb";

/**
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
  prepared: IPreparedArmReads,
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
      (
        { carry }: IHumanArmPlannedReadsArm,
      ): IAutoMovieMotionHumanArmPlanned.IPlanned =>
        carry,
    );
  const { resolve, fits }: IPreparedArmReads = prepared;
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
  const indexed: Map<number, IHumanArmPlannedReadEntry> =
    prepared.index ?? new Map(read.map((entry) => [entry.time, entry]));
  const fixed: Pick<IHumanArmPlannedAtResult, "posture" | "pose"> | undefined =
    prepared.prefix === undefined
      ? undefined
      : {
          posture: prepared.prefix,
          pose: read[0]?.pose ?? resolve(without(prepared.prefix)).pose,
        };
  // Within one planning call, stationary bases from callers that do not pass
  // `prepared.prefix` (gestures, wardrobe, footwear, blade, operations) return
  // numerically identical stripped postures across knots. Reuse the resolved pose
  // by exact value equality (discarded on return, law-design.md).
  let lastStripped: IAutoMovieMotionHumanPosture | undefined;
  let lastPose: IAutoMoviePose | undefined;
  const instants: IHumanArmPlannedInstant[] = [];
  const byTime: Map<number, IHumanArmPlannedInstant> = new Map();
  function instant(t: number): IHumanArmPlannedInstant {
    const known: IHumanArmPlannedInstant | undefined = byTime.get(t);
    if (known !== undefined) return known;
    const made: IHumanArmPlannedInstant = { time: t, fits: [] };
    instants.push(made);
    byTime.set(t, made);
    return made;
  }
  // Refinement and family trials can request bases in any order. The prefix
  // posture owns its branch at the requested time. The hold then continues
  // its own fitted arms in chronological order.
  function at(t: number): IHumanArmPlannedAtResult {
    let found: IHumanArmPlannedReadEntry | undefined = indexed.get(t);
    if (found === undefined) {
      const posture: IAutoMovieMotionHumanPosture = fixed?.posture ??
        before(t, projection);
      let pose: IAutoMoviePose;
      if (fixed !== undefined) pose = fixed.pose;
      else {
        const stripped: IAutoMovieMotionHumanPosture = without(posture);
        if (
          lastStripped !== undefined &&
          lastPose !== undefined &&
          samePosture(lastStripped, stripped)
        )
          pose = lastPose;
        else {
          pose = resolve(stripped).pose;
          lastStripped = stripped;
          lastPose = pose;
        }
      }
      found = {
        time: t,
        posture,
        pose,
        goals: aims(posture, t, projection),
      };
      read.push(found);
      indexed.set(t, found);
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
      if (values === undefined) return goal;
      if ("at" in family) return family.at(values);
      const prepared: IAutoMovieHumanLimbGoal.Choice | undefined =
        members[a]!.choice;
      return prepared !== undefined &&
        "write" in prepared &&
        prepared.owner === family.owner
        ? family.atPrepared(prepared.write)
        : goal;
    };
  }
  const arms: readonly IArm[] = carries.map(prepareArm);

  // What each arm's readings take of the plan alone.
  function prepareArm(
    c: IAutoMovieMotionHumanArmPlanned.IPlanned,
    a: number,
  ): IArm {
    const left: boolean = c.side === "left";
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
    const fitLimb: ReturnType<typeof prepareProjectHumanLimb> =
      fits[a]!;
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
      grasp: prepareHumanArmPlayedGrasp(body, c.side, fixed),
      fingered: prepareFingeredHumanArmClearance(c.side),
      fingers: fingers ?? {},
      // Whether an arm is on its reach from the rest it enters with at a
      // second, that rest carrying the entry pose's fingers: from the span's
      // first instant until its hold. A hold from the first instant already
      // has the hand on its site, shaped by it.
      reaching:
        fingers === undefined || Object.keys(fingers).length === 0
          ? (): boolean => false
          : (t: number): boolean =>
              t >= span.start - 1e-9 && t < own.ready,
      // Travel and the initial guess share only completed fits of the same
      // cached endpoint inputs.
      fitted: (
        t: number,
        pose?: IAutoMoviePose,
      ): IAutoMovieMotionHumanArmAngles.IAngles => {
        const sampled: IHumanArmPlannedInstant = instant(prepared.steady ? span.ready : t);
        const known: IAutoMovieMotionHumanArmAngles.IAngles | undefined =
          sampled.fits[a];
        if (known !== undefined) return known;
        const found: IAutoMovieMotionHumanArmAngles.IAngles = angles(pose ?? fit(t));
        sampled.fits[a] = found;
        return found;
      },
    };
  }
  function travel(sign: -1 | 1): ReturnType<IHumanArmPlannedReads["travel"]> {
    const only: boolean = carries.length === 1;
    const ends: readonly IAutoMovieMotionHumanArmAngles.IAngles[] = arms.map(
      (arm: IArm): IAutoMovieMotionHumanArmAngles.IAngles =>
        sign === 1 ? arm.rest : arm.back,
    );
    return (t: number, pose?: IAutoMoviePose): number => {
      const p: IAutoMovieMotionHumanPosture = at(t).posture;
      return arms.reduce((longest: number, arm: IArm, a: number): number => {
        const fit: IAutoMovieMotionHumanArmAngles.IAngles = arm.fitted(t, pose);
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
  // Constant goal and prefix leave only the contact allowance and the
  // entry finger blend to vary. The steady branch shares each hold mask.
  const repeated: (IHumanArmPlannedInstant | undefined)[] | undefined =
    prepared.steady ? [] : undefined;
  // Exact times remain in byTime. For new times, keep one candidate per
  // obstacle (or pose) identity and arm phase. A changing hand must never
  // scan all earlier poses. A bucket hit is only a hint: compare the full
  // inputs before sharing. Replacing a candidate costs at most a later miss.
  const cachedBases: Map<object, (ICachedBase | undefined)[]> = new Map();
  function base(t: number): IHumanArmTrajectoryProblem["bases"][number] {
    const sampled: IHumanArmPlannedInstant = instant(t);
    let found: IHumanArmTrajectoryProblem["bases"][number] | undefined =
      sampled.base;
    if (found === undefined) {
      let heldMask: number = 0;
      let reachingMask: number = 0;
      for (let a: number = 0; a < arms.length; ++a) {
        if (arms[a]!.held(t)) heldMask |= 1 << a;
        else if (arms[a]!.reaching(t)) reachingMask |= 1 << a;
      }
      if (repeated !== undefined && reachingMask === 0) {
        const prior: IHumanArmPlannedInstant | undefined = repeated[heldMask];
        if (prior !== undefined) {
          sampled.fingers = prior.fingers!;
          sampled.base = prior.base!;
          return sampled.base;
        }
        repeated[heldMask] = sampled;
      }
      // A goal callback may reuse its outer record. Retain the obstacle
      // inputs as they stood here, including the clearance that grows them.
      const goals: IAutoMovieHumanLimbGoal[] = arms.map(
        (arm: IArm): IAutoMovieHumanLimbGoal => {
          const goal: IAutoMovieHumanLimbGoal = arm.goal(t);
          return {
            point: goal.point,
            bend: goal.bend,
            clear: goal.clear,
            clearance: goal.clearance,
            clearExternal: goal.clearExternal,
            rests: goal.rests,
            restsOwn: goal.restsOwn,
            on: goal.on,
            touch: goal.touch,
          };
        },
      );
      // On the reach the hand is shaped during its transport, by the arm's
      // own weight (`IAutoMovieMotionHumanArmCarry.ICarry`, Jeannerod 1984):
      // from the fingers of the rest it enters with (weight 0, read off the
      // displayed entry pose, the predecessor's hand) to the hand this action
      // shapes (weight 1). So the entry check, the first frame and the played
      // digits read the hand on screen at the cut, and the fingers do not
      // snap to the action's hand a frame later.
      const current: IHumanArmPlannedAtResult = at(t);
      const poseAt: IAutoMoviePose = current.pose;
      const shaped: IAutoMovieMotionHumanPosture["joints"][] = arms.map(
        (arm: IArm): IAutoMovieMotionHumanPosture["joints"] =>
          arm.grasp(
            poseAt,
            current.posture,
            (): IAutoMovieMotionHumanArmAngles.IAngles => arm.fitted(t),
          ),
      );
      const states: IAutoMovieMotionHumanPosture["joints"][] = arms.map(
        (arm: IArm, a: number): IAutoMovieMotionHumanPosture["joints"] =>
          (reachingMask & (1 << a)) !== 0
            ? blendHumanArmDigits(arm.fingers, shaped[a]!, arm.weight(t))
            : shaped[a]!,
      );
      const key: object = goals[0]?.clear ?? goals[1]?.clear ?? poseAt;
      const slot: number = heldMask | (reachingMask << arms.length);
      let candidates: (ICachedBase | undefined)[] | undefined = cachedBases.get(
        key,
      );
      if (candidates === undefined) {
        candidates = [];
        cachedBases.set(key, candidates);
      }
      const matched: ICachedBase | undefined = candidates[slot];
      if (matched !== undefined &&
          matched.pose === poseAt &&
          sameBaseGoals(matched.goals, goals, heldMask) &&
          sameJointTables(matched.states, states) &&
          (reachingMask === 0 || sameJointTables(matched.shaped, shaped))) {
        sampled.fingers = states;
        sampled.base = matched.base;
        return matched.base;
      }
      // On the hold the hand lies on what its goal lays it on: those
      // segments are its contact there, and obstacles on the way. What no
      // human body carries (a prop, an animal) is kept clear of too.
      found = motionHumanArmBase(
        arms.reduce(
          (pose: IAutoMoviePose, arm: IArm, a: number): IAutoMoviePose =>
            arm.fingered(pose, states[a]!),
          poseAt,
        ),
        arms.map((_arm: IArm, a: number): IMotionHumanArmBaseArm => ({
          goal: goals[a]!,
          holding: (heldMask & (1 << a)) !== 0,
        })),
      );
      // The speed bound reads the fingertip of the hand the action shapes, not
      // the fingers' change of shape the blend shows: no arm joint makes that
      // change, so the arm is not slowed for it (`IBase.tip`).
      if (reachingMask !== 0) {
        const tip: IAutoMoviePose = arms.reduce(
          (pose: IAutoMoviePose, arm: IArm, a: number): IAutoMoviePose =>
            arm.fingered(pose, shaped[a]!),
          poseAt,
        );
        const own: IHumanArmTrajectoryProblem["bases"][number] = found;
        found = {
          ...own,
          tip,
          ...(own.arms === undefined
            ? {}
            : {
                arms: own.arms.map(
                  (
                    arm: IHumanArmTrajectoryProblem["bases"][number],
                  ): IHumanArmTrajectoryProblem["bases"][number] => ({
                    ...arm,
                    tip,
                  }),
                ),
              }),
        };
      }
      candidates[slot] = {
        pose: poseAt,
        states,
        shaped,
        goals,
        base: found,
      };
      sampled.fingers = states;
      sampled.base = found;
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
    fitted: (
      a: number,
    ): ((t: number) => IAutoMovieMotionHumanArmAngles.IAngles) =>
      arms[a]!.fitted,
    travel,
    instants,
    base,
    holding,
  };
}

/**
 * Rig-only readers shared by the written goals and every family trial.
 */
interface IPreparedArmReads extends IHumanArmPlanConstants {
  /** Shared prefix and authored goals. Trial-specific fits remain separate. */
  index?: Map<number, IHumanArmPlannedReadEntry>;
  resolve: ReturnType<typeof prepareResolveHumanPosture>;
  fits: readonly ReturnType<typeof prepareProjectHumanLimb>[];
}

/**
 * One planned arm's readers.
 */
interface IArm {
  /**
   * Its goal.
   */
  goal: (t: number) => IAutoMovieHumanLimbGoal;

  /**
   * Whether it holds.
   */
  held: (t: number) => boolean;

  /**
   * Whether it reaches from its entry's fingers.
   */
  reaching: (t: number) => boolean;

  /**
   * How far it has reached.
   */
  weight: (t: number) => number;

  /**
   * The angles it leaves from.
   */
  rest: IAutoMovieMotionHumanArmAngles.IAngles;

  /**
   * The angles it returns to.
   */
  back: IAutoMovieMotionHumanArmAngles.IAngles;

  /**
   * A posture without this arm's goal.
   */
  alone: (p: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture;

  /**
   * The longest probe arc of its blend.
   */
  longest: ReturnType<typeof prepareHumanArmObservationLongest>;

  /**
   * The hand's fingers as the action shapes them.
   */
  grasp: ReturnType<typeof prepareHumanArmPlayedGrasp>;

  /**
   * A pose with the hand's fingers given.
   */
  fingered: ReturnType<typeof prepareFingeredHumanArmClearance>;

  /**
   * The fingers of the rest it leaves from.
   */
  fingers: IAutoMovieMotionHumanPosture["joints"];

  /**
   * Its own fit of its goal.
   */
  fitted: (
    t: number,
    pose?: IAutoMoviePose,
  ) => IAutoMovieMotionHumanArmAngles.IAngles;
}

/**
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

/** One resolved arm-planning base reused across structurally identical knots. */
interface ICachedBase {
  readonly pose: IAutoMoviePose;
  readonly states: readonly IAutoMovieMotionHumanPosture["joints"][];
  readonly shaped: readonly IAutoMovieMotionHumanPosture["joints"][];
  readonly goals: readonly IAutoMovieHumanLimbGoal[];
  readonly base: IHumanArmTrajectoryProblem["bases"][number];
}

/** Exact structural equality on stripped postures without planned arms. */
function samePosture(
  a: IAutoMovieMotionHumanPosture,
  b: IAutoMovieMotionHumanPosture,
): boolean {
  if (a === b) return true;
  if (
    !Object.is(a.root.x, b.root.x) ||
    !Object.is(a.root.y, b.root.y) ||
    !Object.is(a.root.z, b.root.z) ||
    !Object.is(a.yaw, b.yaw) ||
    !Object.is(a.pitch, b.pitch) ||
    !Object.is(a.roll, b.roll) ||
    !Object.is(a.compression, b.compression) ||
    a.digits !== b.digits ||
    a.rotation !== b.rotation
  )
    return false;
  if (!sameJointTable(a.joints, b.joints)) return false;
  const aLimbs: IAutoMovieMotionHumanPosture["limbs"] = a.limbs;
  const bLimbs: IAutoMovieMotionHumanPosture["limbs"] = b.limbs;
  if (aLimbs === bLimbs) return true;
  return (
    sameLimbGoal(aLimbs.leftLeg, bLimbs.leftLeg) &&
    sameLimbGoal(aLimbs.rightLeg, bLimbs.rightLeg) &&
    sameLimbGoal(aLimbs.leftArm, bLimbs.leftArm) &&
    sameLimbGoal(aLimbs.rightArm, bLimbs.rightArm)
  );
}

/** Exact equality of two posture joint tables. */
function sameJointTable(
  a: IAutoMovieMotionHumanPosture["joints"],
  b: IAutoMovieMotionHumanPosture["joints"],
): boolean {
  if (a === b) return true;
  const aKeys: string[] = Object.keys(a);
  const bKeys: string[] = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  for (let i: number = 0; i < aKeys.length; ++i) {
    const key: keyof IAutoMovieMotionHumanPosture["joints"] =
      aKeys[i]! as keyof IAutoMovieMotionHumanPosture["joints"];
    const av: readonly [number, number, number] | undefined = a[key];
    const bv: readonly [number, number, number] | undefined = b[key];
    if (av === bv) continue;
    if (
      av === undefined ||
      bv === undefined ||
      !Object.is(av[0], bv[0]) ||
      !Object.is(av[1], bv[1]) ||
      !Object.is(av[2], bv[2])
    )
      return false;
  }
  return true;
}

/** Exact equality of two arrays of joint tables. */
function sameJointTables(
  a: readonly IAutoMovieMotionHumanPosture["joints"][],
  b: readonly IAutoMovieMotionHumanPosture["joints"][],
): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (!sameJointTable(a[i]!, b[i]!)) return false;
  return true;
}

/** Exact equality of two limb goals on non-planned limbs. */
function sameLimbGoal(
  a: IAutoMovieHumanLimbGoal | undefined,
  b: IAutoMovieHumanLimbGoal | undefined,
): boolean {
  if (a === b) return true;
  if (a === undefined || b === undefined) return false;
  if (
    !Object.is(a.point.x, b.point.x) ||
    !Object.is(a.point.y, b.point.y) ||
    !Object.is(a.point.z, b.point.z) ||
    !Object.is(a.bend.x, b.bend.x) ||
    !Object.is(a.bend.y, b.bend.y) ||
    !Object.is(a.bend.z, b.bend.z) ||
    a.on !== b.on ||
    a.planted !== b.planted ||
    a.elbow !== b.elbow ||
    a.seed !== b.seed ||
    a.reference !== b.reference ||
    a.freedom !== b.freedom ||
    a.family !== b.family ||
    a.clear !== b.clear ||
    a.clearExternal !== b.clearExternal ||
    a.rests !== b.rests ||
    a.restsOwn !== b.restsOwn
  )
    return false;
  if (a.rotation !== b.rotation) {
    if (
      a.rotation === undefined ||
      b.rotation === undefined ||
      !Object.is(a.rotation.x, b.rotation.x) ||
      !Object.is(a.rotation.y, b.rotation.y) ||
      !Object.is(a.rotation.z, b.rotation.z) ||
      !Object.is(a.rotation.w, b.rotation.w)
    )
      return false;
  }
  if (a.contact !== b.contact) {
    if (
      a.contact === undefined ||
      b.contact === undefined ||
      !Object.is(a.contact.x, b.contact.x) ||
      !Object.is(a.contact.y, b.contact.y) ||
      !Object.is(a.contact.z, b.contact.z)
    )
      return false;
  }
  return true;
}

/**
 * Whether two goal arrays produce identical `motionHumanArmBase` obstacle and
 * rest views, including the amount each set of obstacles grows.
 */
function sameBaseGoals(
  a: readonly IAutoMovieHumanLimbGoal[],
  b: readonly IAutoMovieHumanLimbGoal[],
  heldMask: number,
): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) {
    const ga: IAutoMovieHumanLimbGoal = a[i]!;
    const gb: IAutoMovieHumanLimbGoal = b[i]!;
    if (ga === gb) continue;
    if (
      ga.clear !== gb.clear ||
      !Object.is(ga.clearance, gb.clearance) ||
      ga.clearExternal !== gb.clearExternal ||
      ga.rests !== gb.rests ||
      ga.restsOwn !== gb.restsOwn
    )
      return false;
    if (
      (heldMask & (1 << i)) !== 0 &&
      (ga.on !== gb.on || ga.touch !== gb.touch)
    )
      return false;
  }
  return true;
}
