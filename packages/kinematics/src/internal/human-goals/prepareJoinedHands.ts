import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieResult,
  IAutoMovieMotionHumanMeeting as Meeting,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { openPalmThumb } from "../human-hand/openPalmThumb";
import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { IJoinedHand } from "./IJoinedHand";
import type { ITouchPair } from "./ITouchPair";
import { pairTouches } from "./pairTouches";
import { prepareJoinedPlace } from "./prepareJoinedPlace";
import { prepareJoinedTurns } from "./prepareJoinedTurns";
import { rotateSwivelPole } from "./rotateSwivelPole";

/**
 * Join the hands that two performers declare on each other.
 *
 * Two touches that join the same two hands are one contact, told from both
 * sides. Both hands read one place and one attitude, so neither follows the
 * other's fitted arm. A hand that only the partner's touch takes to a place goes
 * there in the same way. Touches that leave no time to go back and come again
 * keep the hands together from one to the next.
 *
 * @param consumed Links that another law has played.
 * @returns The arms and contacts, and the touches that they play.
 */
export function prepareJoinedHands(
  context: IGoalContext,
  actions: readonly IHumanAction[],
  consumed: ReadonlySet<IHumanAction.Part>,
): Result<prepareJoinedHands.IPrepared> {
  const pairs = new Map<string, ITouchPair[]>();
  const holds = new Set<Meeting.ILinkHold<string>>();
  for (const pair of pairTouches(context, actions, consumed)) {
    const { lead, follow } = pair;
    for (const { hold, declared } of [lead, follow])
      if (declared) holds.add(hold.hold);
    const key: string = JSON.stringify([lead, follow].map((
      { hold: { row, side }, surface, declared },
    ) =>
      [row.performer, row.action, side, declared ? null : surface]));
    pairs.set(key, [...pairs.get(key) ?? [], pair]);
  }

  const arms: IGoalTrack[] = [];
  const contacts: Reader.IContact[] = [];
  for (const pair of pairs.values()) {
    pair.sort((a, b) => a.lead.hold.arrival - b.lead.hold.arrival);
    const chains: ITouchPair[][] = [];
    for (const joint of pair) {
      const last: ITouchPair | undefined = chains.at(-1)?.at(-1);
      if (
        last &&
        (joint.lead.hold.begin < last.lead.hold.end ||
        joint.follow.hold.begin < last.follow.hold.end)
      )
        chains.at(-1)!.push(joint);
      else chains.push([joint]);
    }
    for (const chain of chains) {
      const { lead, follow } = chain[0]!;
      // An act that is cut before the hands meet leaves them where they are.
      if (
        lead.hold.arrival > lead.hold.row.interval.end ||
        follow.hold.arrival > follow.hold.row.interval.end
      )
        continue;
      context.visit?.(lead.hold.row);
      const hands = [
        handOf(
          context,
          chain.map((joint) => joint.lead),
        ),
        handOf(
          context,
          chain.map((joint) => joint.follow),
        ),
      ] as const;
      if (!hands[0].success) return hands[0];
      if (!hands[1].success) return hands[1];
      const both: readonly [IJoinedHand, IJoinedHand] = [
        hands[0].value,
        hands[1].value,
      ];
      const turned = prepareJoinedTurns(
        context,
        both,
        prepareJoinedPlace(context, both),
      );
      if (!turned.success) return turned;
      for (const [index, hand] of both.entries())
        arms.push(prepareArm(context, hand, [lead, follow][index]!.parts, (
          instant,
        ) => {
          const frames = turned.value(instant);
          return frames.success ? { success: true, value: frames.value[index]! } : frames;
        }));
      for (const { lead: one, follow: two } of chain) {
        const start: number = Math.max(one.hold.arrival, two.hold.arrival);
        const end: number = Math.min(
          one.hold.departure,
          two.hold.departure,
          one.hold.row.interval.end,
          two.hold.row.interval.end,
        );
        if (start >= end) continue;
        for (
          const { declared, hold: { row, side, partner, hold } } of
          [one, two]
        ) if (
          declared
        ) contacts.push({
          performer: row.performer, action: row.action, part: `${side}Hand`, start, end, kind: hold.kind, counterpart: partner,
          ...(hold.kind === "bear" ? { load: 0 } : {}),
          support: { kind: "person", subject: partner, type: "bone", bone: context.rigs.get(partner)!.sites.get(hold.on.site)!.bone },
        });
      }
    }
  }
  return { success: true, value: { arms, contacts, holds } };
}

/** Companion types of {@link prepareJoinedHands}. */
export namespace prepareJoinedHands {
  export interface IPrepared {
    readonly arms: readonly IGoalTrack[];
    readonly contacts: readonly Reader.IContact[];
    /** The touches that the arms play. */
    readonly holds: ReadonlySet<Meeting.ILinkHold<string>>;
  }
}

type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerFinding, null>;

function handOf(
  context: IGoalContext,
  sides: readonly ITouchPair.ISide[],
): Result<IJoinedHand> {
  const { hold: { row, side, partner, hold }, surface: name } = sides[0]!;
  const rig = context.rigs.get(row.performer);
  const surface = rig?.sites.get(name);
  const fit = rig && prepareLimbFit(rig, `${side}Arm`);
  return surface && fit
    ? {
        success: true,
        value: {
          holds: sides.map((item) => item.hold),
          surface: surface.frame,
          fit,
        },
      }
    : motionFailure(
        "motion.link",
        "reference",
        partner,
        "a measured hand on a posed arm",
        "The joined hand has no surface or no articulated arm.",
        [row.action, "holds", hold.on.site],
      );
}

/** Bring one of the joined hands to its place, hold it there and take it back. */
function prepareArm(
  context: IGoalContext,
  { holds, surface }: IJoinedHand,
  parts: readonly IHumanAction.Part[],
  held: (instant: Reader.IInstant) => Result<Frame>,
): IGoalTrack {
  const { row, side, begin, arrival } = holds[0]!;
  const limit: number = row.interval.end;
  const release: number = Math.min(limit, holds.at(-1)!.departure);
  const end: number = Math.min(limit, holds.at(-1)!.end);
  const rig = context.rigs.get(row.performer);
  const { share } = Sampling.prepareMinimumJerk();
  // A hand that another part shapes keeps that shape.
  const shaped: boolean = parts.some((part) => (part.type === "handShape" || part.type === "handSequence" ||
    part.type === "handClose") && part.props.side === side);
  const thumb: readonly IAutoMovieJointPose[] | undefined = !shaped &&
    rig?.skeleton?.bones.some(({ bone }) => bone === `${side}ThumbMetacarpal`) ? openPalmThumb(rig, side) : undefined;
  const digits: ReadonlySet<Bone> | undefined = thumb &&
    new Set(thumb.map((
    { bone },
  ) => bone));
  return {
    performer: row.performer, action: row.action, limb: `${side}Arm`, start: begin, end,
    freeArm: { arrival, release, digits, base: (instant) => context.base(row.performer, instant) },
    at(instant, owner) {
      const time: number = instant.filmSecond;
      if (time < begin || time > end) return { success: true, value: null };
      const hand = owner.bones?.[Index[`${side}Hand`]];
      if (!hand) return motionFailure("motion.link", "reference", side, "a posed arm",
        "The joined hand has no measured wrist.", [row.action]);
      const goal = held(instant);
      if (!goal.success) return goal;
      const near: number = share(time < arrival ? (time - begin) / (arrival - begin)
        : time > release ? (end - time) / (end - release) : 1);
      const rest: Frame = Rigid.prepareCompose(owner.root)(Rigid.bone(hand));
      const pose: Frame = near === 1 ? goal.value : {
        position: V.prepareLerp(rest.position, goal.value.position)(near),
        rotation: Q.prepareSlerp(rest.rotation, goal.value.rotation)(near),
      };
      const bend = rotateSwivelPole(owner, side, pose.position, 0);
      if (!bend) return motionFailure("motion.link", "reference", side, "a posed arm",
        "The joined hand has no measured bend plane.", [row.action]);
      const touch: boolean = holds.some((hold) => hold.arrival <= time && time <= hold.departure);
      return { success: true, value: {
        point: pose.position, rotation: pose.rotation, bend, reach: "exact",
        ...(touch ? { contact: surface.position, touch: true as const } : {}),
        ...(thumb && digits && rig?.resolve && rig.skeleton ? { fitted: opened(rig.resolve, rig.skeleton.id, owner, thumb, digits, near) } : {}),
      } };
    },
  };
}

/** The entered pose with the thumb a share of the way to its open place. */
function opened(
  resolve: NonNullable<NonNullable<ReturnType<IGoalContext["rigs"]["get"]>>["resolve"]>,
  skeleton: string,
  owner: Reader.ISubject,
  thumb: readonly IAutoMovieJointPose[],
  digits: ReadonlySet<Bone>,
  near: number,
) {
  const base = owner.motion?.pose ?? { skeleton, root: null, joints: [] };
  const pose = { ...base, joints: [
    ...base.joints.filter(({ bone }) => !digits.has(bone)),
    ...thumb.map((open): IAutoMovieJointPose => {
      const entered = base.joints.find(({ bone }) => bone === open.bone);
      const toward = (axis: "flexion" | "abduction" | "twist"): number => {
        const from: number = entered?.[axis] ?? 0;
        return from + ((open[axis] ?? 0) - from) * near;
      };
      return { bone: open.bone, flexion: toward("flexion"), abduction: toward("abduction"), twist: toward("twist") };
    }),
  ] };
  return { pose, bones: resolve(pose) };
}
