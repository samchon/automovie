import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMoviePose,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanArmAngles } from "./AutoMovieMotionHumanArmAngles";
import { AutoMovieMotionHumanArmCarry } from "./AutoMovieMotionHumanArmCarry";
import { AutoMovieMotionHumanArmPlanned } from "./AutoMovieMotionHumanArmPlanned";
import { AutoMovieMotionInterval } from "./AutoMovieMotionInterval";
import { composeMotionHumanAction } from "./composeMotionHumanAction";
import { trajectoryArmGoalBase } from "./trajectoryArmGoalBase";
import { trajectoryArmGoalShownRests } from "./trajectoryArmGoalShownRests";
import { motionClock } from "./motionClock";
import { motionHumanArmPlannedChoice } from "./motionHumanArmPlannedChoice";

/*
 * A law's arm goal, written afresh at every second of its plan, planned instead
 * as one admitted trajectory of the arm over a span
 * (`AutoMovieMotionHumanArmCarry.carried` with the span).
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
 * (`AutoMovieMotionHumanArmCarry.carried`), as the plan is composed.
 * When the plan writes no goal for the arm at an instant the
 * trajectory reads.
 */
export function trajectoryArmGoal(
  props: trajectoryArmGoal.IProps,
): IAutoMovieMotionHumanActionPlan {
  const later: readonly IAutoMovieMotionHumanArmPlanned.ISpan[] =
    props.transports ?? [];
  if (later.length === 0) return lay(props);
  // The trajectories' goals' families (`IAutoMovieHumanLimbGoal.IFamily`), each
  // read where its trajectory's planner reads it, at its hold's first instant:
  // chosen as one, since a choice one trajectory admits may leave a later trajectory
  // none (a pinch's turn that leaves the palm grip no admitted turn).
  const limb: trajectoryArmGoal.Limb = `${props.side}Arm`;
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
    // its planner's own admission (`AutoMovieMotionHumanArmPlanned.decided`);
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
              AutoMovieMotionHumanArmPlanned.decided(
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
      AutoMovieMotionHumanArmPlanned.decided(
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
  props: trajectoryArmGoal.IProps,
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
function lay(props: trajectoryArmGoal.IProps): IAutoMovieMotionHumanActionPlan {
  const { plan }: trajectoryArmGoal.IProps = props;
  const arms: readonly trajectoryArmGoal.IArm[] = [props, ...(props.with ?? [])];
  // Arms traced together are one trajectory problem: one group, solved
  // when the first of them is prepared, each arm on its own hold.
  const group: IAutoMovieMotionHumanArmPlanned.ITogether | undefined =
    props.together ??
    (arms.length > 1 ? AutoMovieMotionHumanArmPlanned.together() : undefined);
  const beside: IAutoMovieMotionHumanArmPlanned.ITogether | undefined =
    props.beside;
  const kept: Map<trajectoryArmGoal.Limb, IAutoMovieMotionHumanPosture["joints"]> =
    new Map();
  // Each arm's angles where its trajectory is to end, kept until the composition
  // is laid (trajectoryArmGoalBase), solved once here.
  const returned: Map<
    trajectoryArmGoal.Limb,
    IAutoMovieMotionHumanPosture["joints"]
  > = new Map();
  function read(
    seconds: number,
    resolution?: trajectoryArmGoal.Resolution,
    projection?: trajectoryArmGoal.Projection,
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanPosture {
    return plan.posture(seconds, channels, resolution, projection);
  }

  for (const arm of arms) {
    const back: IAutoMoviePose = resolveHumanPosture(
      props.context.body,
      read((arm.span ?? props.span).end),
    );
    const chain: ReadonlySet<AutoMovieHumanoidBone> =
      new Set<AutoMovieHumanoidBone>(trajectoryArmGoal.bones(arm.side));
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
  const rests: Map<trajectoryArmGoal.Limb, IAutoMovieMotionHumanArmAngles.IAngles> =
    new Map();
  const starts: Set<number> = new Set<number>(
    arms.map(
      (arm: trajectoryArmGoal.IArm): number => (arm.span ?? props.span).start,
    ),
  );
  for (const start of starts)
    if (start > 1e-9)
      for (const [limb, rest] of trajectoryArmGoalShownRests(
        props.context,
        plan,
        shownAt,
        arms.filter(
          (arm: trajectoryArmGoal.IArm): boolean =>
            (arm.span ?? props.span).start === start,
        ),
        start,
      ))
        rests.set(limb, rest);
  // The plan's events, seconds: each one inside an arm's hold carries the
  // goal's pose there and is a waypoint of its trajectory (`ISpan.knots`).
  const events: readonly number[] = plan.events.map(
    (event: IAutoMovieMotionEvent): number => event.share * plan.duration,
  );
  const primitives: IAutoMovieMotionHumanPrimitive[] = arms.map(
    (arm: trajectoryArmGoal.IArm): IAutoMovieMotionHumanPrimitive => {
      const limb: trajectoryArmGoal.Limb = `${arm.side}Arm`;
      const span: IAutoMovieMotionHumanArmPlanned.ISpan = trajectoryArmGoal.knotted(
        arm.span ?? props.span,
        events,
      );
      return AutoMovieMotionHumanArmCarry.carried({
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
        rest: rests.get(limb) ?? trajectoryArmGoal.rest(props.context, arm),
        // A return ends on the plan's own arm at the span's end, which the
        // plan shows from there on, or whose angles the arm keeps after it
        // (`after: "angles"`), so the seam after the span meets it.
        ...(span.relax < span.end - 1e-9
          ? {
              back: AutoMovieMotionHumanArmAngles.angles(
                resolveHumanPosture(props.context.body, read(span.end)),
                arm.side,
              ),
            }
          : {}),
        weight: (seconds: number): number =>
          seconds <= span.relax
            ? AutoMovieMotionInterval.progress(span.start, span.ready, seconds)
            : 1 -
              AutoMovieMotionInterval.progress(span.relax, span.end, seconds),
        goal: (
          _posture: IAutoMovieMotionHumanPosture,
          seconds: number,
          resolution?: trajectoryArmGoal.Resolution,
          projection?: trajectoryArmGoal.Projection,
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
        (e: IAutoMovieMotionEvent): trajectoryArmGoal.Instant => ({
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
        for (const bone of trajectoryArmGoal.bones(arm.side))
          if (ended[bone] !== undefined) angles[bone] = ended[bone];
        kept.set(`${arm.side}Arm`, angles);
      }
    },
    ...(composed.follows === undefined ? {} : { follows: composed.follows }),
    goals: plan,
  };
  return traced;
}

/*
 * Companion types, records and readers of `trajectoryArmGoal`.
 */
export namespace trajectoryArmGoal {
  /*
   * The plan whose posture writes the arm's goal: a traced plan's law plan,
   * any other plan itself. A law-side judgement of the goal (a strike's event
   * on its target, a lift's height) reads this, since the traced posture
   * writes the arm's angles and no goal.
   * Parameter plan: A plan, traced or not.
   * Returns: The plan that writes the goal.
   */
  export function goals(
    plan: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    return plan.goals ?? plan;
  }
  /*
   * One arm a trajectory lays: its side, its rest, its span and the carry's own
   * per-arm members.
   */
  export interface IArm extends Partial<
    Pick<IAutoMovieMotionHumanArmCarry.ICarry, TrajectoryArmGoalArm>
  > {
    /*
     * The arm.
     */
    side: AutoMovieHumanSide;

    /*
     * The arm's angles a trajectory starting with the action leaves from, and the
     * arm from which the display's trajectory of the plan's own goal runs to a
     * trajectory that starts later, which leaves from where that one shows the arm
     * (`trajectoryArmGoalShownRests`); the arm as the action is entered when absent
     * (`AutoMovieMotionHumanArmAngles.angles` of the entry pose), the rest every trajectory takes unless
     * its law states another.
     */
    rest?: IAutoMovieMotionHumanArmAngles.IAngles;

    /*
     * The arm's own instants, for an arm of `with` whose span differs; the
     * trajectory's `span` when absent. Arms laid together whose spans differ stay
     * one trajectory problem, each arm's site read on its own hold
     * (`AutoMovieMotionHumanArmPlanned.planned`).
     */
    span?: IAutoMovieMotionHumanArmPlanned.ISpan;
  }

  /*
   * A plan whose arm goals are to be planned as one trajectory.
   */
  export interface IProps
    extends
      Omit<IArm, "span">,
      Partial<Pick<IAutoMovieMotionHumanArmCarry.ICarry, TrajectoryArmGoalProps>> {
    /*
     * The action's context: its body, and the arms it is entered with, every
     * trajectory's rest where its arm states none (`IArm.rest`).
     */
    context: IContext;

    /*
     * The law's plan, whose posture writes every traced arm's goal at every
     * second the trajectory reads.
     */
    plan: IAutoMovieMotionHumanActionPlan;

    /*
     * The trajectory's instants, seconds since the plan's start: the reach from
     * `start` to `ready`, the hold on the plan's goal to `relax`, the return to
     * `end`.
     */
    span: IAutoMovieMotionHumanArmPlanned.ISpan;

    /*
     * The arm's later transports, in order, each starting where the one before
     * ends: the reach from `start` to the plan's goal at `ready`, the hold on
     * it to `relax`, the return to `end`. Each is its own trajectory of this arm
     * alone, leaving from the arm the one before left; the members of the
     * first span alone (`rest`, `hold`, `with`, `together`, `beside`, `base`,
     * `perceived`, `tracked`) do not carry over. None when absent.
     */
    transports?: readonly IAutoMovieMotionHumanArmPlanned.ISpan[];

    /*
     * The other arm, laid in the same trajectory as one trajectory problem: a
     * support hand, or the second hand on one implement (a two-handed blade, a
     * club, a bat, a putter), whose closing segments name each other in `grasp`
     * so the hands on the implement are its contact, not a collision. None when
     * absent.
     */
    with?: readonly IArm[];

    /*
     * The law's plan without the traced arms' goals, for a goal that reads
     * another performer (a punch on a defender, a hand on a partner): the
     * trajectory is laid on its posture, so laying never evaluates the live goal
     * and the other performer is read only as each arm's `perceived` gives it,
     * under the reaction delay. `plan` itself when absent.
     */
    base?: IAutoMovieMotionHumanActionPlan;

    /*
     * What the arm does after its span: the plan's own goal again ("goal", the
     * default), fitted on the body as it moves on, or the angles its trajectory
     * ended with ("angles"), carried by the body, for a hand that holds what it
     * lifted while the body straightens under it.
     */
    after?: After;
  }
  /*
   * A span with the plan's events inside its hold as its knots
   * (`IAutoMovieMotionHumanArmPlanned.ISpan.knots`): each event carries the
   * goal's pose at its instant, so the trajectory has a waypoint there, as trajopt
   * imposes a pose term at a timestep (github.com/joschu/trajopt,
   * `src/trajopt/problem_description.cpp`; Schulman et al. 2014, IJRR 33:1251,
   * section VII-B). The hold's own ends are waypoints already.
   * Parameter span: The span, seconds since the plan's start.
   * Parameter events: The plan's events, seconds since the plan's start.
   * Returns: The span with its knots, ascending and without repeats; the span
   * itself when no event lies inside its hold.
   */
  export function knotted(
    span: IAutoMovieMotionHumanArmPlanned.ISpan,
    events: readonly number[],
  ): IAutoMovieMotionHumanArmPlanned.ISpan {
    const inside: number[] = events.filter(
      (t: number): boolean => t > span.ready + 1e-9 && t < span.relax - 1e-9,
    );
    if (inside.length === 0) return span;
    const knots: number[] = [
      ...new Set<number>([...(span.knots ?? []), ...inside]),
    ].sort((a: number, b: number): number => a - b);
    return { ...span, knots };
  }

  /*
   * What a trajectory reads of its action's context: the body, and the pose the
   * action is entered with, whose arms are every trajectory's rest where its arm
   * states none. An action's context is one; a helper that lays a trajectory from
   * another pose (a seed, an address) states that pose as the entry.
   */
  export interface IContext {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The entry: the displayed pose the action is entered with.
     */
    entry: Pick<IAutoMovieMotionHumanEntryState, "pose">;
  }

  /*
   * An arm's rest: the one its law states, else the arm as the action is
   * entered (`AutoMovieMotionHumanArmAngles.angles` of the entry pose), so a
   * trajectory plans from the
   * entry state (motion laws, law-design.md "Entry state").
   * Parameter context: The action's context.
   * Parameter arm: The arm.
   * Returns: Its rest angles.
   */
  export function rest(
    context: IContext,
    arm: Pick<IArm, TrajectoryArmGoalRestArm>,
  ): IAutoMovieMotionHumanArmAngles.IAngles {
    return (
      arm.rest ??
      AutoMovieMotionHumanArmAngles.angles(context.entry.pose, arm.side)
    );
  }

  /*
   * The arm limb a side names.
   */
  export type Limb = "leftArm" | "rightArm";
  /*
   * The bones of an arm whose angles the trajectory writes.
   */
  export type Bone = `${AutoMovieHumanSide}${"UpperArm" | "LowerArm" | "Hand"}`;

  /*
   * The bones of an arm whose angles the trajectory writes, kept after it.
   * Parameter side: The arm.
   * Returns: The upper arm, the forearm and the hand.
   */
  export function bones(side: AutoMovieHumanSide): readonly Bone[] {
    return [`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`];
  }

  /*
   * A borrowed same-body forward-kinematics reader of a posture read.
   */
  export type Resolution = Parameters<
    IAutoMovieMotionHumanActionPlan["posture"]
  >[2];

  /*
   * A borrowed same-body range-of-motion projector of a posture read.
   */
  export type Projection = Parameters<
    IAutoMovieMotionHumanActionPlan["posture"]
  >[3];

  /*
   * A named instant of the plan's clock.
   */
  export type Instant = Parameters<typeof motionClock>[1][number];

  /*
   * What a traced arm does after its span (`IProps.after`).
   */
  export type After = "goal" | "angles";

  /*
   * The alternatives of `TrajectoryArmGoalArm`'s site.
   */
  type TrajectoryArmGoalArm =
    | "disc"
    | "skinDistance"
    | "grasp"
    | "perceived"
    | "tracked"
    | "on"
    | "hold";

  /*
   * The alternatives of `TrajectoryArmGoalProps`'s site.
   */
  type TrajectoryArmGoalProps = "together" | "beside" | "pace";

  /*
   * The alternatives of `TrajectoryArmGoalRestArm`'s site.
   */
  type TrajectoryArmGoalRestArm = "side" | "rest";
}
