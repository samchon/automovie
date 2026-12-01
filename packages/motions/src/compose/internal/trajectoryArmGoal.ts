import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieEntry,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanArmAnglesAngles } from "./AutoMovieMotionHumanArmAngles";
import { humanArmCarryCarried } from "./humanArmCarryCarried";
import { humanArmPlannedDecided, humanArmPlannedTogether } from "./AutoMovieMotionHumanArmPlanned";
import { motionIntervalProgress } from "./motionIntervalProgress";
import { composeMotionHumanAction } from "./composeMotionHumanAction";
import { trajectoryArmGoalBase } from "./trajectoryArmGoalBase";
import { trajectoryArmGoalShownRests } from "./trajectoryArmGoalShownRests";
import { motionClock } from "./motionClock";
import { motionHumanArmPlannedChoice } from "./motionHumanArmPlannedChoice";
import type { TrajectoryArmGoalLimb } from "./TrajectoryArmGoalLimb";
import type { ITrajectoryArmGoalArm } from "./ITrajectoryArmGoalArm";
import type { ITrajectoryArmGoalProps } from "./ITrajectoryArmGoalProps";
import { trajectoryArmGoalBones } from "./trajectoryArmGoalBones";
import { trajectoryArmGoalKnotted } from "./trajectoryArmGoalKnotted";
import { trajectoryArmGoalRest } from "./trajectoryArmGoalRest";

/*
 * A law's arm goal, written afresh at every second of its plan, planned instead
 * as one admitted trajectory of the arm over a span
 * (`humanArmCarryCarried` with the span).
 *
 * A plan whose posture writes a moving or turning arm goal at each second
 * leaves the limb fit to solve every second alone: where two arm solutions
 * nearly tie, one instant takes the other branch and the arm pops (a 93° turn
 * of the upper arm within 1/120 s in a floor pick-up), and nothing admits the
 * trajectory against the body or the floor. Here the plan's own goal is read at the
 * span's instants and the arm is laid once: the reach from `rest` to the hold,
 * then the hold fitted instant by instant on the branch and swivel the instant
 * before chose, then the return, admitted under the trajectory's clearance and
 * speed bounds or optimised (`AutoMovieMotionHumanArmTrajectory`,
 * `HumanArmTrajectory`). Everything else of the plan (the body, the other
 * limbs, the digits, the events, contacts, holds and refusals) is the plan's
 * own; only its posture is replaced, and the law's plan stays readable for
 * judgements of the goal (`goals`). A stroke whose hold is its delivery
 * declares its own speed bound (`pace`), which the trajectory is admitted against
 * in place of a reach's pace. A goal on another performer is laid causally: the
 * law gives the goal as the performer perceived it when the plan starts
 * (`perceived`), so the trajectory never reads the other performer ahead of that
 * second, and may follow the live goal on the hold by a bounded correction
 * (`tracked`). Two arms on one implement, or an arm and its support, are laid
 * in one trajectory (`with`) as one trajectory problem, the hands on the implement
 * excused from each other by their declared `grasp`. After the span the arm
 * keeps the angles its trajectory ended with, carried by the body: a hand that
 * holds what it lifted rides up with a body that straightens, with no goal left
 * to solve.
 *
 * A plan whose hand moves between several keys (a grip, a carry to a second
 * grip, a placement) names its later transports (`transports`): each is laid
 * as its own admitted trajectory, its reach leaving from the arm the trajectory before
 * it left and arriving on the plan's goal at its `ready`, so every transport
 * between keys is the planner's joint-space trajectory within the arm's range, the
 * turn of the hand included, and only each hold follows the goal instant by
 * instant.
 * Parameter props: The plan, the arm, its rest, its span and the carry's optional
 * members.
 * Returns: The plan with the arm written by its planned trajectory.
 * When no arm trajectory meets the trajectory's constraints
 * (`humanArmCarryCarried`), as the plan is composed.
 * When the plan writes no goal for the arm at an instant the
 * trajectory reads.
 */
export function trajectoryArmGoal(
  props: ITrajectoryArmGoalProps,
): IAutoMovieMotionHumanActionPlan {
  const later: readonly IAutoMovieMotionHumanArmPlanned.ISpan[] =
    props.transports ?? [];
  if (later.length === 0) return lay(props);
  // The trajectories' goals' families (`IAutoMovieHumanLimbGoal.IFamily`), each
  // read where its trajectory's planner reads it, at its hold's first instant:
  // chosen as one, since a choice one trajectory admits may leave a later trajectory
  // none (a pinch's turn that leaves the palm grip no admitted turn).
  const limb: TrajectoryArmGoalLimb = `${props.side}Arm`;
  const families: Map<string, IAutoMovieHumanLimbGoal.IFamily> = new Map();
  for (const span of [props.span, ...later]) {
    const family: IAutoMovieHumanLimbGoal.IFamily | undefined =
      props.plan.posture(span.ready).limbs[limb]?.family;
    if (family !== undefined && !families.has(family.key))
      families.set(family.key, family);
  }
  const initial: IAutoMovieMotionHumanActionPlan = chain(props, later);
  if (families.size === 0) return initial;
  let traced: IAutoMovieMotionHumanActionPlan = initial;
  return {
    ...initial,
    posture: (...read: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>) =>
      traced.posture(...read),
    // The choice is the planner's own search over every trajectory's families at
    // once (`motionHumanArmPlannedChoice`), a choice admitted where every
    // trajectory, laid in turn from the arm the one before left, is admitted by
    // its planner's own admission (`humanArmPlannedDecided`);
    // the trajectories are then laid at it and solved.
    prepare: (): void => {
      const values: ReadonlyMap<string, readonly number[]> =
        motionHumanArmPlannedChoice(
          families,
          (choice: ReadonlyMap<string, readonly number[]>): boolean => {
            for (const [key, family] of families)
              family.choose(choice.get(key)!);
            const trial: IAutoMovieMotionHumanActionPlan = chain(props, later);
            try {
              humanArmPlannedDecided(
                { values: choice, trial: true },
                (): void => trial.prepare?.(),
              );
              return true;
            } catch (error: unknown) {
              if (error instanceof AutoMovieMotionHumanRefusal) return false;
              throw error;
            }
          },
        ).values;
      for (const [key, family] of families) family.choose(values.get(key)!);
      traced = chain(props, later);
      humanArmPlannedDecided(
        { values, trial: false },
        (): void => traced.prepare?.(),
      );
    },
  };
}

/*
 * The trajectories of an arm over its first span and its later transports, each
 * laid from the arm the one before left (`trajectoryArmGoal.transports`).
 */
function chain(
  props: ITrajectoryArmGoalProps,
  later: readonly IAutoMovieMotionHumanArmPlanned.ISpan[],
): IAutoMovieMotionHumanActionPlan {
  // Every trajectory but the last keeps the angles it ended with until the next
  // one takes the arm over at that instant, so each next trajectory leaves from
  // the arm shown there (`trajectoryArmGoalShownRests` on a base that writes the
  // arm's joints, not its goal).
  let traced: IAutoMovieMotionHumanActionPlan = lay({
    ...props,
    after: "angles",
  });
  later.forEach(
    (span: IAutoMovieMotionHumanArmPlanned.ISpan, i: number): void => {
      const before: IAutoMovieMotionHumanActionPlan = traced;
      traced = lay({
        context: props.context,
        side: props.side,
        // The goal is the law's own; the preparation runs the trajectories
        // before this one, each of which runs the law's.
        plan:
          before.prepare === undefined
            ? props.plan
            : { ...props.plan, prepare: before.prepare },
        base: before,
        span,
        after: i === later.length - 1 ? (props.after ?? "goal") : "angles",
        ...(props.disc === undefined ? {} : { disc: props.disc }),
        ...(props.skinDistance === undefined
          ? {}
          : { skinDistance: props.skinDistance }),
        ...(props.grasp === undefined ? {} : { grasp: props.grasp }),
        ...(props.on === undefined ? {} : { on: props.on }),
        ...(props.pace === undefined ? {} : { pace: props.pace }),
      });
    },
  );
  return { ...traced, goals: props.plan };
}

/*
 * One admitted trajectory of the plan's arms over one span (`trajectoryArmGoal`).
 */
function lay(props: ITrajectoryArmGoalProps): IAutoMovieMotionHumanActionPlan {
  const { plan }: ITrajectoryArmGoalProps = props;
  const arms: readonly ITrajectoryArmGoalArm[] = [props, ...(props.with ?? [])];
  // Arms traced together are one trajectory problem: one group, solved
  // when the first of them is prepared, each arm on its own hold.
  const group: IAutoMovieMotionHumanArmPlanned.ITogether | undefined =
    props.together ??
    (arms.length > 1 ? humanArmPlannedTogether() : undefined);
  const beside: IAutoMovieMotionHumanArmPlanned.ITogether | undefined =
    props.beside;
  const kept: Map<TrajectoryArmGoalLimb, IAutoMovieMotionHumanPosture["joints"]> =
    new Map();
  // Each arm's angles where its trajectory is to end, kept until the composition
  // is laid (trajectoryArmGoalBase), solved once here.
  const returned: Map<
    TrajectoryArmGoalLimb,
    IAutoMovieMotionHumanPosture["joints"]
  > = new Map();
  function read(
    seconds: number,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection,
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanPosture {
    return plan.posture(seconds, channels, resolution, projection);
  }

  for (const arm of arms) {
    const back: IAutoMoviePose = resolveHumanPosture(
      props.context.body,
      read((arm.span ?? props.span).end),
    ).pose;
    const chain: ReadonlySet<AutoMovieHumanoidBone> =
      new Set<AutoMovieHumanoidBone>(trajectoryArmGoalBones(arm.side));
    const angles: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of back.joints)
      if (chain.has(joint.bone))
        angles[joint.bone] = [
          joint.flexion ?? 0,
          joint.abduction ?? 0,
          joint.twist ?? 0,
        ];
    returned.set(`${arm.side}Arm`, angles);
  }

  // Whether the trajectory is laid: the composition below prepares it, and its
  // planner reads each arm's goal at the seconds it reads the base at, so
  // until then the base reads the whole posture, shared with the goal.
  let laid: boolean = false;
  const base: IAutoMovieMotionHumanActionPlan = trajectoryArmGoalBase({
    props,
    plan,
    arms,
    kept,
    returned,
    read,
    laid: (): boolean => laid,
    composed: (): IAutoMovieMotionHumanActionPlan => composed,
  });
  // What the display shows of the arms before their trajectories, which a trajectory
  // starting after its action leaves from (`trajectoryArmGoalShownRests`): read
  // once per start the group's arms share.
  function shownAt(seconds: number): IAutoMovieMotionHumanPosture {
    return props.base === undefined
      ? read(seconds)
      : props.base.posture(seconds);
  }
  const rests: IAutoMovieEntry<TrajectoryArmGoalLimb, IAutoMovieMotionHumanArmAngles.IAngles>[] =
    [];
  const starts: number[] = Array.from(arms.map(
      (arm: ITrajectoryArmGoalArm): number => (arm.span ?? props.span).start,
    )).filter(
(item: number, index: number, list: readonly number[]): boolean => list.indexOf(item) === index,
);
  for (const start of starts)
    if (start > 1e-9)
      for (const [limb, rest] of trajectoryArmGoalShownRests(
        props.context,
        plan,
        shownAt,
        arms.filter(
          (arm: ITrajectoryArmGoalArm): boolean =>
            (arm.span ?? props.span).start === start,
        ),
        start,
      ))
        {
const at: number = rests.findIndex((entry: IAutoMovieEntry<TrajectoryArmGoalLimb, IAutoMovieMotionHumanArmAngles.IAngles>): boolean => entry.key === limb);
const next: IAutoMovieEntry<TrajectoryArmGoalLimb, IAutoMovieMotionHumanArmAngles.IAngles> = { key: limb, value: rest };
if (at < 0) rests.push(next);
else rests[at] = next;
}
  // The plan's events, seconds: each one inside an arm's hold carries the
  // goal's pose there and is a waypoint of its trajectory (`ISpan.knots`).
  const events: readonly number[] = plan.events.map(
    (event: IAutoMovieMotionEvent): number => event.share * plan.duration,
  );
  const primitives: IAutoMovieMotionHumanPrimitive[] = arms.map(
    (arm: ITrajectoryArmGoalArm): IAutoMovieMotionHumanPrimitive => {
      const limb: TrajectoryArmGoalLimb = `${arm.side}Arm`;
      const span: IAutoMovieMotionHumanArmPlanned.ISpan = trajectoryArmGoalKnotted(
        arm.span ?? props.span,
        events,
      );
      return humanArmCarryCarried({
        ...(group === undefined ? {} : { together: group }),
        ...(beside === undefined ? {} : { beside }),
        ...(arm.disc === undefined ? {} : { disc: arm.disc }),
        ...(arm.skinDistance === undefined
          ? {}
          : { skinDistance: arm.skinDistance }),
        ...(arm.grasp === undefined ? {} : { grasp: arm.grasp }),
        // A hand on an implement the other hand carries rides that hand's
        // planned site (`IAutoMovieMotionHumanArmCarry.ICarry.on`).
        ...(arm.on === undefined ? {} : { on: arm.on }),
        // The law's own fit of the hold's first goal, which the hold continues.
        ...(arm.hold === undefined ? {} : { hold: arm.hold }),
        ...(props.pace === undefined ? {} : { pace: props.pace }),
        ...(arm.perceived === undefined ? {} : { perceived: arm.perceived }),
        ...(arm.tracked === undefined ? {} : { tracked: arm.tracked }),
        body: props.context.body,
        side: arm.side,
        from: span.start,
        to: span.end,
        span,
        // A trajectory leaves from the arm the display shows as it takes over:
        // the entry's at the action's start, and the plan's own as the display
        // shows it there for a trajectory that starts later
        // (`trajectoryArmGoalShownRests`), so the seam before the span meets it.
        rest: rests.find((entry: IAutoMovieEntry<TrajectoryArmGoalLimb, IAutoMovieMotionHumanArmAngles.IAngles>): boolean => entry.key === limb)?.value ?? trajectoryArmGoalRest(props.context, arm),
        // A return ends on the plan's own arm at the span's end, which the
        // plan shows from there on, or whose angles the arm keeps after it
        // (`after: "angles"`), so the seam after the span meets it.
        ...(span.relax < span.end - 1e-9
          ? {
              back: humanArmAnglesAngles(
                resolveHumanPosture(props.context.body, read(span.end)).pose,
                arm.side,
              ),
            }
          : {}),
        weight: (seconds: number): number =>
          seconds <= span.relax
            ? motionIntervalProgress(span.start, span.ready, seconds)
            : 1 -
              motionIntervalProgress(span.relax, span.end, seconds),
        goal: (
          _posture: IAutoMovieMotionHumanPosture,
          seconds: number,
          resolution?: IAutoMoviePoseResolution.ISource,
          projection?: IAutoMovieMotionHumanPosture.Projection,
        ): IAutoMovieHumanLimbGoal => {
          const goal: IAutoMovieHumanLimbGoal | undefined = read(
            seconds,
            resolution,
            projection,
          ).limbs[limb];
          if (goal === undefined)
            throw new Error(
              `The plan writes no ${limb} goal at ${seconds} s for its trajectory to read`,
            );
          return goal;
        },
      });
    },
  );
  // Read by the base only after the span, once the composition exists.
  const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base,
    clock: motionClock(
      plan.duration,
      plan.events.map(
        (e: IAutoMovieMotionEvent): IAutoMovieMotionClockInstant => ({
          name: e.name,
          seconds: e.share * plan.duration,
        }),
      ),
    ),
    primitives,
  });
  laid = true;
  // An arm that follows its partner live (`tracked`) is planned by its
  // follower; the composition names it (`IAutoMovieMotionHumanActionPlan.follows`),
  // so a plan-level reading of the plan's own goals never reads the partner.
  const traced: IAutoMovieMotionHumanActionPlan = {
    ...plan,
    posture: composed.posture,
    // The composition's preparation runs the law's own and solves the arms'
    // trajectories on it, and then each arm's ending angles the base keeps after
    // its trajectory.
    prepare: (): void => {
      composed.prepare?.();
      kept.clear();
      for (const arm of arms) {
        const span: IAutoMovieMotionHumanArmPlanned.ISpan =
          arm.span ?? props.span;
        const ended: IAutoMovieMotionHumanPosture["joints"] = composed.posture(
          span.end,
        ).joints;
        const angles: IAutoMovieMotionHumanPosture["joints"] = {};
        for (const bone of trajectoryArmGoalBones(arm.side))
          if (ended[bone] !== undefined) angles[bone] = ended[bone];
        kept.set(`${arm.side}Arm`, angles);
      }
    },
    ...(composed.follows === undefined ? {} : { follows: composed.follows }),
    goals: plan,
  };
  return traced;
}
