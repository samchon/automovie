import { prepareHumanArmJointCarry } from "./motionHumanArmJointCarry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanArmSwing } from "../../posture/internal/HumanArmSwing";
import { HumanHandAttitude } from "../../posture/internal/HumanHandAttitude";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareHumanArmChainContinued } from "./AutoMovieMotionHumanArmChain";
import { prepareHumanArmFollowFollower } from "./AutoMovieMotionHumanArmFollow";
import {
  humanArmPlannedPlanned,
  humanArmPlannedTogether,
} from "./AutoMovieMotionHumanArmPlanned";
import type { IHumanArmPlannedDecision } from "./AutoMovieMotionHumanArmPlanned";
import { prepareHumanArmPlayedWritten } from "./humanArmPlayedWritten";
import { motionHumanArmCarryHung } from "./motionHumanArmCarryHung";
import { prepareHumanArmCarrySpan } from "./motionHumanArmCarrySpan";
import { prepareHumanArmJointTrajectory } from "./motionHumanArmJointTrajectory";
import { prepareHumanArmCarryHungEntering } from "./humanArmCarryHungEntering";
import type { HumanArmJointTrajectoryReader } from "./HumanArmJointTrajectoryReader";
import type { IHumanArmJointTrajectoryInput } from "./IHumanArmJointTrajectoryInput";
import { HUMAN_CHANNEL_ORDER } from "./HUMAN_CHANNEL_ORDER";
import type { HumanArmSwingEntered } from "../../posture/internal/HumanArmSwingEntered";
import { prepareHumanArmCarryPace } from "./humanArmCarryPace";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * An arm carried toward a goal: the joint-space carry between held angles
 * (`AutoMovieMotionHumanArmAngles`) and a goal, and the primitive that writes
 * an arm, planned over its action (`AutoMovieMotionHumanArmPlanned`) or
 * carried, the members `AutoMovieMotionHumanArm` names.
 */

/*
 * An arm carried toward a goal by a weight: the arm's whole action planned
 * once as one trajectory with the other arms of its group
 * (`humanArmPlannedPlanned`), read off the posture so far the
 * composer gives, over the span the caller states in its clock's instants, or
 * the span its weight states (`motionHumanArmStated`).
 * Without a span the arm keeps the deprecated joint-space carry (`carry`),
 * each law's until it states its span. A planned arm that follows a person
 * (`ICarry.tracked`) is the plan with a bounded correction toward the goal
 * read at each second of the hold
 * (`humanArmFollowFollower`).
 * Parameter props: The carry.
 * Returns: The primitive, on the arm's channel.
 * When a planned arm has no trajectory that meets its
 * constraints: when its action is composed (`prepare`), or at the first
 * second written where nothing composes it.
 */
export function humanArmCarryCarried(
  props: IAutoMovieMotionHumanArmCarry.ICarry,
  decision?: IHumanArmPlannedDecision,
): IAutoMovieMotionHumanPrimitive {
  const left: boolean = props.side === "left";
  const limb: "leftArm" | "rightArm" = left ? "leftArm" : "rightArm";
  const handBone: "leftHand" | "rightHand" = left ? "leftHand" : "rightHand";
  const handPlace: number = AutoMovieEngineBoneIndex[handBone];
  const requested: readonly AutoMovieHumanoidBone[] = [handBone];
  const span: IAutoMovieMotionHumanArmPlanned.ISpan | undefined = props.span;
  const sides: readonly AutoMovieHumanSide[] = [props.side];
  const held: IHumanArmJointTrajectoryInput["held"] = left
    ? { left: props.rest }
    : { right: props.rest };
  const written: ReturnType<typeof prepareHumanArmPlayedWritten> =
    prepareHumanArmPlayedWritten(props.side);
  const entering: ReturnType<typeof prepareHumanArmCarryHungEntering> =
    prepareHumanArmCarryHungEntering(props);
  const jointCarry: ReturnType<typeof prepareHumanArmJointCarry> =
    prepareHumanArmJointCarry(props.body);
  // The hand held to an attitude, only where the carry states one.
  const heldOnPlan:
    | ReturnType<typeof HumanHandAttitude.prepareHeld>
    | undefined =
    props.attitude === undefined
      ? undefined
      : HumanHandAttitude.prepareHeld(props.body, props.side, true);
  const heldOffPlan:
    | ReturnType<typeof HumanHandAttitude.prepareHeld>
    | undefined =
    props.attitude === undefined
      ? undefined
      : HumanHandAttitude.prepareHeld(props.body, props.side);
  const resolveHand: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(props.body, requested);
  const handBones: ReturnType<typeof preparePoseBones> = preparePoseBones(
    props.body,
    requested,
  );

  // The arm's whole action, solved once over its span, with the other
  // arms of its group, at its place among them.
  const group: IAutoMovieMotionHumanArmPlanned.ITogether =
    props.beside ?? props.together ?? humanArmPlannedTogether();
  const place: number = group.carries.push(props) - 1;

  // A group planned beside solves each member alone, in turn, on the shared
  // base with the members before it moving as planned (`besides`,
  // `IAutoMovieMotionHumanArmCarry.beside`): two problems of one arm's
  // nine coordinates, where one problem of both arms' eighteen costs
  // several times as much (measured on a six-second stretch: 95 s of a
  // 146 s spec in the joint problem's optimiser).
  // Each member leaves and regains the arm hanging as the body around it
  // lets it hang there (`hung`), the arm its writes hold off the plan.
  function solve(
    before: (t: number) => IAutoMovieMotionHumanPosture,
  ): readonly IAutoMovieMotionHumanArmTrajectory.Played[] {
    return props.beside === undefined
      ? humanArmPlannedPlanned(
          props.body,
          // One problem over every member's span, each arm on its own hold.
          prepareHumanArmCarrySpan(group.carries)(span!),
          group.carries.map(
            (
              member: IAutoMovieMotionHumanArmCarry.ICarry,
            ): IAutoMovieMotionHumanArmCarry.ICarry =>
              motionHumanArmCarryHung(
                member,
                prepareHumanArmCarrySpan([member])(span!),
                before,
              ),
          ),
          before,
          group,
          prepareHumanArmCarryPace(group.carries),
          undefined,
          decision,
        )
      : besides(before);
  }
  // Each member beside the others is planned alone, in the order its hand
  // reaches its goal (ties by side), on the posture so far with every
  // member planned before it moving as its plan has it: the other arm is
  // where it is at each instant, not where it rested, so two hands whose
  // goals lie close cannot pass through each other.
  function besides(
    before: (t: number) => IAutoMovieMotionHumanPosture,
  ): readonly IAutoMovieMotionHumanArmTrajectory.Played[] {
    const solved: IAutoMovieMotionHumanArmTrajectory.Played[] = [];
    let shown: (t: number) => IAutoMovieMotionHumanPosture = before;
    for (const { member, at, own } of group.carries
      .map(
        (member: IAutoMovieMotionHumanArmCarry.ICarry, at: number): IMember => ({
          member,
          at,
          // A member's own span, or the action's where it states none.
          own: member.span === undefined ? span! : member.span,
        }),
      )
      .sort(
        (a: IMember, b: IMember): number =>
          a.own.ready - b.own.ready ||
          (a.member.side === "left" ? 0 : 1) -
            (b.member.side === "left" ? 0 : 1),
      )) {
      const played: IAutoMovieMotionHumanArmTrajectory.Played =
        humanArmPlannedPlanned(
          member.body,
          own,
          [motionHumanArmCarryHung(member, own, shown)],
          shown,
          group,
          prepareHumanArmCarryPace([member]),
          undefined,
          decision,
        )[0]!;
      solved[at] = played;
      shown = prepareShown(shown, member.side, own, played);
    }
    return solved;
  }
  function planned(
    before: (t: number) => IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanArmTrajectory.Played {
    if (group.solved === undefined) {
      // A refusal is the solve's outcome as a solution is: read again, it
      // is thrown again, not solved again.
      if (group.refused !== undefined) throw group.refused;
      if (group.solving === true)
        throw new Error(
          "Two arms moved together are solved from the first of them",
        );
      group.solving = true;
      try {
        group.solved = solve(before);
      } catch (error: unknown) {
        if (error instanceof AutoMovieMotionHumanRefusal) group.refused = error;
        throw error;
      } finally {
        group.solving = false;
      }
    }
    return group.solved[place]!;
  }
  // What the arm reads of other performers, solved once the performance is
  // placed (`ready`): a followed arm's correction grid
  // (`prepareHumanArmFollowFollower`); an arm with no span's goal
  // along the action's trajectory (`AutoMovieMotionHumanArmChain`), each knot
  // continuing the swivel the trajectory chose before it, on the posture so
  // far; and the arm's room as it entered the action (`entering`). Before,
  // a write reads each at its own time.
  let follow:
    | ((t: number) => IAutoMovieMotionHumanArmClearance.IArm)
    | undefined;
  let chain:
    | ReturnType<typeof prepareHumanArmChainContinued>
    | undefined;
  let handed: HumanArmSwingEntered | undefined;
  // The swing that lets the hanging arm out, prepared once the entry is read.
  let swing: ReturnType<typeof prepareHumanArmSwing> | undefined;
  // The joint-space carry off the plan, solved at knots once the performance
  // is placed (`motionHumanArmJointTrajectory`).
  let trajectory: HumanArmJointTrajectoryReader | undefined;
  function goaled(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    projector?: IAutoMovieMotionHumanPosture.Projection | undefined,
  ): IAutoMovieMotionHumanPosture {
    const goal: IAutoMovieHumanLimbGoal = props.goal(posture, t, projector);
    return {
      ...posture,
      limbs: left
        ? { ...posture.limbs, leftArm: goal }
        : { ...posture.limbs, rightArm: goal },
    };
  }
  // The carry's inputs at a time: the goaled posture so far, along the
  // arm's trajectory where it has no span, from its rest by its weight.
  function input(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    projector?: IAutoMovieMotionHumanPosture.Projection | undefined,
  ): IHumanArmJointTrajectoryInput {
    const weight: number = props.weight(t);
    const aimed: IAutoMovieMotionHumanPosture = goaled(posture, t, projector);
    return {
      posture: chain !== undefined && weight > 0 ? chain(t, aimed) : aimed,
      sides,
      held,
      weight,
    };
  }
  // Where the plan is the whole write: past its start, up to its end, or on
  // where the hand stays on its site.
  const readsFrom: number =
    span !== undefined &&
    props.tracked !== true &&
    props.attitude === undefined
      ? span.start
      : Infinity;
  const planEnd: number =
    span === undefined || span.relax >= span.end ? Infinity : span.end;
  return {
    channels: [limb],
    // A planned arm plays its hand's fingers as its plan carries them
    // (`AutoMovieMotionHumanArmPlayed`), over the hand's own primitive.
    ...(span === undefined ? {} : { plays: [handBone] }),
    // An arm that follows a person reads that person live (`follower`).
    ...(span !== undefined && props.tracked === true ? { follows: true } : {}),
    reads: (t: number): readonly AutoMovieMotionHumanChannel[] =>
      t > readsFrom && t <= planEnd ? [] : HUMAN_CHANNEL_ORDER,
    start: props.start,
    end: props.end,
    // The group is planned when the action is, on the posture so far
    // before its first member, which leaves every member's arm out.
    ...(span === undefined
      ? {}
      : {
          prepare: (
            before: (t: number) => IAutoMovieMotionHumanPosture,
          ): void => void planned(before),
        }),
    ready: (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
      handed = entering(before(props.start));
      swing = prepareHumanArmSwing(props.body, sides, handed);
      if (span === undefined)
        chain = prepareHumanArmChainContinued(
          props.body,
          props.end,
          (t: number): IAutoMovieMotionHumanPosture => goaled(before(t), t),
          sides,
        );
      else if (props.tracked === true)
        follow = prepareHumanArmFollowFollower(
          props.body,
          props,
          span,
          planned(before),
          before,
        );
      // The stretches the display reads the carry on: off the plan's span
      // (`onPlan` below), knotted adaptively there.
      const stretches: (readonly [number, number])[] = (
        span === undefined
          ? [[props.start, props.end] as const]
          : [
              [props.start, Math.min(props.end, span.start)] as const,
              ...(span.relax >= span.end
                ? []
                : [[Math.max(props.start, span.end), props.end] as const]),
            ]
      ).filter(([a, b]: readonly [number, number]): boolean => b > a);
      trajectory =
        stretches.length === 0
          ? undefined
          : prepareHumanArmJointTrajectory(
              props.body,
              stretches,
              (t: number): IHumanArmJointTrajectoryInput =>
                input(before(t), t),
            );
    },
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      before?: (t: number) => IAutoMovieMotionHumanPosture,
      projection?: IAutoMovieMotionHumanPosture.Projection | undefined,
    ): IAutoMovieMotionHumanPosture => {
      const weight: number = props.weight(t);
      let out: IAutoMovieMotionHumanPosture;
      // The plan holds over its span, and on past its end where the hand
      // stays on its site to the end (`ISpan.relax` at `end`), as nothing
      // returns it. An arm that follows a person is the plan with a bounded
      // correction toward the goal read at each time of the hold.
      const so: (t: number) => IAutoMovieMotionHumanPosture =
        before ?? ((): IAutoMovieMotionHumanPosture => posture);
      // The planned arm at an instant, its hand's fingers as the plan
      // plays them there (`prepareHumanArmPlayedWritten`). A followed arm
      // before the performance is placed shows its plan.
      function placed(time: number): IAutoMovieMotionHumanPosture {
        const played: IAutoMovieMotionHumanArmTrajectory.IPlayed =
          planned(so)(time);
        return written(
          posture,
          follow === undefined ? played : follow(time),
          played.digits,
        );
      }
      // The planned trajectory holds through its span's last instant: a return
      // ends on its `back` there, and the rest-to-goal blend outside the
      // span, whose weight has fallen to none at that instant, would show
      // the rest instead. It holds from its first instant too, its rest,
      // the arm the display shows as the trajectory takes over: the blend there
      // would show the goal's own fit where the trajectory starts on its hold,
      // another elbow for the same hand.
      const onPlan: boolean =
        span !== undefined && t >= span.start && t <= planEnd;
      if (onPlan) out = placed(t);
      else {
        const carried: IHumanArmJointTrajectoryInput = input(
          posture,
          t,
          projection,
        );
        out =
          trajectory === undefined
            ? jointCarry(carried.posture, carried.held, carried.weight)
            : trajectory(t, carried.posture, carried.weight);
      }
      // Off its plan at weight 0 the arm hangs at its rest, which the legs
      // and trunk the action moves may come into: it is let out as any
      // hanging arm is (`HumanArmSwing.of`), the same arm a planned span
      // leaves and regains (`hung`).
      if (!onPlan && weight <= 0)
        out = (
          swing ??
          prepareHumanArmSwing(
            props.body,
            sides,
            handed ?? entering(so(props.start)),
          )
        )(out);
      if (props.attitude === undefined || weight <= 0 || weight >= 1)
        return out;

      // The hand held to its attitude on the arm as written
      // (`HumanHandAttitude`), between the hands its two ends show: weight 1
      // writes a planned arm's own hand, so its end is the plan's at the
      // hold's nearer edge, carried on the trunk now; the goal's fit else.
      // A planned forearm keeps the twist its contact trajectory admitted.
      // Wrist attitude can then track only within the wrist's own range.
      function hand(shown: IAutoMovieMotionHumanPosture): IAutoMovieQuaternion {
        return handBones(resolveHand(shown).pose)[handPlace]!.worldRotation;
      }
      const ended: IAutoMovieMotionHumanPosture = onPlan
        ? placed(t <= span!.ready ? span!.ready : span!.relax)
        : goaled(posture, t, projection);
      return (onPlan ? heldOnPlan! : heldOffPlan!)(
        out,
        props.attitude(
          posture,
          t,
          hand(out),
          hand(jointCarry(posture, held, 0)),
          hand(ended),
          weight,
        ),
      );
    },
  };
}

/*
 * The posture so far with a planned member's arm and hand as its plan plays
 * them over its span.
 */
function prepareShown(
  before: (t: number) => IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  { start, end }: IAutoMovieMotionHumanArmPlanned.ISpan,
  played: IAutoMovieMotionHumanArmTrajectory.Played,
): (t: number) => IAutoMovieMotionHumanPosture {
  const written: ReturnType<typeof prepareHumanArmPlayedWritten> =
    prepareHumanArmPlayedWritten(side);
  return (t: number): IAutoMovieMotionHumanPosture => {
    const posture: IAutoMovieMotionHumanPosture = before(t);
    if (t < start || t > end) return posture;
    const arm: IAutoMovieMotionHumanArmTrajectory.IPlayed = played(t);
    return written(posture, arm, arm.digits);
  };
}

/*
 * A member beside the others: its carry, its place in the group and the span
 * its plan covers, seconds since the action's start.
 */
interface IMember {
  member: IAutoMovieMotionHumanArmCarry.ICarry;
  at: number;
  own: IAutoMovieMotionHumanArmPlanned.ISpan;
}
