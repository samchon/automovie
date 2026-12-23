import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanMeeting as Meeting,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { openPalmThumb } from "../human-hand/openPalmThumb";
import { motionFailure } from "../motion/motionFailure";
import { handSite } from "./handSite";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { IJoinedHand } from "./IJoinedHand";
import type { IPartnerHold } from "./IPartnerHold";
import { prepareJoinedPlace } from "./prepareJoinedPlace";
import { prepareJoinedTurns } from "./prepareJoinedTurns";
import { readPartnerHold } from "./readPartnerHold";
import { rotateSwivelPole } from "./rotateSwivelPole";

type Result<T> = IAutoMovieResult<T, IAutoMovieCompilerFinding, null>;

/**
 * Join the hands that two performers declare on each other.
 *
 * Two touches that join the same two hands are one contact, told from both
 * sides. Both hands read one place and one attitude, so neither follows the
 * other's fitted arm. Touches that leave no time to go back and come again keep
 * the hands together from one to the next.
 *
 * @param consumed Links that another law has played.
 * @returns The arms and contacts, and the touches that they play.
 */
export function prepareJoinedHands(
  context: IGoalContext,
  actions: readonly IHumanAction[],
  consumed: ReadonlySet<IHumanAction.Part>,
): Result<prepareJoinedHands.IPrepared> {
  const read: { readonly hold: IPartnerHold; readonly action: IHumanAction }[] = [];
  for (const action of actions) for (const part of action.parts) {
    if (part.type !== "meetingLink" || part.props.role !== "lead" || consumed.has(part)) continue;
    for (const hold of part.props.holds) {
      if (hold.effector.type !== "hand") continue;
      const bound = readPartnerHold(action.row, part.props, hold, hold.effector.side);
      if (bound.success) read.push({ hold: bound.value, action });
    }
  }
  const pairs = new Map<string, { readonly lead: IPartnerHold; readonly follow: IPartnerHold }[]>();
  const holds = new Set<Meeting.ILinkHold<string>>();
  const acts = new Map<IPartnerHold, IHumanAction>(read.map(({ hold, action }) => [hold, action]));
  for (const { hold: lead } of read) {
    if (holds.has(lead.hold)) continue;
    const mate = read.find(({ hold: other }) => !holds.has(other.hold) && other.partner === lead.row.performer &&
      lead.partner === other.row.performer && lies(context, lead, other) && lies(context, other, lead) &&
      Math.max(lead.arrival, other.arrival) < Math.min(lead.departure, other.departure));
    if (!mate) continue;
    holds.add(lead.hold).add(mate.hold.hold);
    const ordered = lead.row.performer < lead.partner ? { lead, follow: mate.hold } : { lead: mate.hold, follow: lead };
    const key: string = JSON.stringify([ordered.lead.row.performer, ordered.lead.row.action, ordered.lead.side,
      ordered.follow.row.performer, ordered.follow.row.action, ordered.follow.side]);
    const pair = pairs.get(key);
    if (pair) pair.push(ordered);
    else pairs.set(key, [ordered]);
  }

  const arms: IGoalTrack[] = [];
  const contacts: Reader.IContact[] = [];
  for (const pair of pairs.values()) {
    pair.sort((a, b) => a.lead.arrival - b.lead.arrival);
    const chains: (typeof pair)[] = [];
    for (const joint of pair) {
      const last = chains.at(-1)?.at(-1);
      if (last && (joint.lead.begin < last.lead.end || joint.follow.begin < last.follow.end)) chains.at(-1)!.push(joint);
      else chains.push([joint]);
    }
    for (const chain of chains) {
      const { lead, follow } = chain[0]!;
      // An act that is cut before the hands meet leaves them where they are.
      if (lead.arrival > lead.row.interval.end || follow.arrival > follow.row.interval.end) continue;
      context.visit?.(lead.row);
      const hands = [handOf(context, chain.map((joint) => joint.lead)), handOf(context, chain.map((joint) => joint.follow))] as const;
      if (!hands[0].success) return hands[0];
      if (!hands[1].success) return hands[1];
      const both: readonly [IJoinedHand, IJoinedHand] = [hands[0].value, hands[1].value];
      const turned = prepareJoinedTurns(context, both, prepareJoinedPlace(context, both));
      if (!turned.success) return turned;
      for (const [index, hand] of both.entries())
        arms.push(prepareArm(context, hand, acts.get(hand.holds[0]!)!, (instant) => {
          const frames = turned.value(instant);
          return frames.success ? { success: true, value: frames.value[index]! } : frames;
        }));
      for (const joint of chain) {
        const start: number = Math.max(joint.lead.arrival, joint.follow.arrival);
        const end: number = Math.min(joint.lead.departure, joint.follow.departure,
          joint.lead.row.interval.end, joint.follow.row.interval.end);
        if (start >= end) continue;
        for (const { row, side, partner, hold } of [joint.lead, joint.follow]) contacts.push({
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

/** The surface that a hand joins with. Fingers close with the palm on what they hold. */
function surfaceOf(context: IGoalContext, { row, hold, side }: IPartnerHold) {
  const surface = hold.effector.type === "hand" && hold.kind === "bear" ? hold.effector.surface : undefined;
  return context.rigs.get(row.performer)?.sites.get(handSite(side, surface));
}

/** Whether a touch lies on the bone of the partner's touching surface. */
function lies(context: IGoalContext, { partner, hold: { on } }: IPartnerHold, other: IPartnerHold): boolean {
  const under: Bone | undefined = context.rigs.get(partner)?.sites.get(on.site)?.bone;
  return under !== undefined && under === surfaceOf(context, other)?.bone && under === `${other.side}Hand` &&
    !on.along && (on.entity === undefined || on.entity === partner);
}

function handOf(context: IGoalContext, holds: readonly IPartnerHold[]): Result<IJoinedHand> {
  const { row, side, partner } = holds[0]!;
  const rig = context.rigs.get(row.performer);
  const surface = surfaceOf(context, holds[0]!);
  const fit = rig && prepareLimbFit(rig, `${side}Arm`);
  return surface && fit ? { success: true, value: { holds, surface: surface.frame, fit } }
    : motionFailure("motion.link", "reference", partner, "a measured hand on a posed arm",
      "The joined hand has no surface or no articulated arm.", [row.action, "holds", holds[0]!.hold.on.site]);
}

/** Bring one of the joined hands to its place, hold it there and take it back. */
function prepareArm(
  context: IGoalContext,
  { holds, surface }: IJoinedHand,
  { row, parts }: IHumanAction,
  held: (instant: Reader.IInstant) => Result<Frame>,
): IGoalTrack {
  const { side, begin, arrival } = holds[0]!;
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
  const digits: ReadonlySet<Bone> | undefined = thumb && new Set(thumb.map(({ bone }) => bone));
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
