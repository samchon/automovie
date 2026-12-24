import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone as Bone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import type { IPartnerHold } from "./IPartnerHold";
import type { ITouchPull } from "./ITouchPull";
import { carriedBy } from "./carriedBy";
import { goalFrame } from "./goalFrame";
import { pairTouches } from "./pairTouches";
import { readPartnerHold } from "./readPartnerHold";

/**
 * Find what the touches of partners ask of the trunks that carry them.
 *
 * Joined hands ask each body to bring its arm's root within the arm's length of
 * where they meet: the declared place, else the middle between both roots. A
 * touch that takes the partner's trunk to a declared place asks the partner to
 * bring the touched surface there, and the one who touches to bring the arm's
 * root near enough. A body is asked for nothing at a place that it carries itself.
 *
 * @param context The bodies as their acts alone show them.
 * @reference `IAutoMovieMotionHumanMeeting.ILinkHold.at`
 */
export function readTouchPulls(
  context: IGoalContext,
  actions: readonly IHumanAction[],
): ITouchPull[] {
  const pulls: ITouchPull[] = [];

  /** An arm's root and the length of its two links, in the world. */
  function armOf(
    performer: string,
    side: AutoMovieHumanSide,
    instant: Reader.IInstant,
  ): { root: Vector; length: number } | null {
    const actor = context.base(performer, instant);
    const [upper, lower, hand] = (["UpperArm", "LowerArm", "Hand"] as const)
      .map((part) => actor?.bones?.[Index[`${side}${part}`]]?.worldPosition);
    return actor && upper && lower && hand
      ? {
          root: Rigid.preparePoint(actor.root)(upper),
          length: V.distance(upper, lower) + V.distance(lower, hand),
        }
      : null;
  }
  function placeOf(
    target: Target,
    performer: string,
    instant: Reader.IInstant,
  ): Vector | null {
    const actor = context.base(performer, instant);
    const frame = actor && goalFrame(context, target, instant, actor);
    return frame?.success ? frame.value.position : null;
  }
  function pull(
    { begin, arrival, departure, end, row: { interval } }: IPartnerHold,
    performer: string,
    read: ITouchPull["read"],
  ): void {
    if (arrival > interval.end) return;
    pulls.push({
      performer,
      begin,
      arrival,
      departure: Math.min(departure, interval.end),
      end: Math.min(end, interval.end),
      read,
    });
  }

  // Links with another chain than a hand belong to laws of their own.
  const others = new Set<IHumanAction.Part>(actions.flatMap(({ parts }) => parts.filter((
    part,
  ) =>
    part.type === "meetingLink" && part.props.holds.some(({ effector }) => effector.type !== "hand"))));
  const pairs = pairTouches(context, actions, others);
  const joined = new Set(
    pairs.flatMap(({ lead, follow }) => [lead.hold.hold, follow.hold.hold]),
  );
  for (const { lead, follow } of pairs) {
    const owner: IPartnerHold = lead.hold.hold.at ? lead.hold : follow.hold;
    const at: Target | undefined = owner.hold.at;
    for (
      const [own, other] of
      [
        [lead.hold, follow.hold],
        [follow.hold, lead.hold],
      ] as const
    ) {
      const { row: { performer }, side } = own;
      if (at && carriedBy(at, owner.row.performer) === performer) continue;
      pull(own, performer, (instant) => {
        const arm = armOf(performer, side, instant);
        if (!arm) return null;
        if (at) {
          const to: Vector | null = placeOf(at, owner.row.performer, instant);
          return to && { from: arm.root, to, within: arm.length };
        }
        const mate = armOf(other.row.performer, other.side, instant);
        // The shorter arm counts for both, since the hands meet in the middle.
        return mate && { from: arm.root, to: V.scale(V.add(arm.root, mate.root), 0.5), within: Math.min(arm.length, mate.length) };
      });
    }
  }
  for (const { row, parts } of actions) for (const part of parts) {
    if (
      part.type !== "meetingLink" ||
      part.props.role !== "lead" ||
      others.has(part)
    )
      continue;
    for (const hold of part.props.holds) {
      const { at, on, effector } = hold;
      if (
        !at ||
        effector.type !== "hand" ||
        joined.has(hold) ||
        on.along ||
        (on.entity !== undefined &&
        on.entity !== part.props.partner)
      )
        continue;
      const touch = readPartnerHold(row, part.props, hold, effector.side);
      const { partner } = part.props;
      const rig = context.rigs.get(partner);
      const bone = rig?.sites.get(on.site)?.bone;
      if (!touch.success || !rig || !bone || onLimb(rig, bone)) continue;
      const bearer: string | null = carriedBy(at, row.performer);
      if (bearer !== partner) pull(touch.value, partner, (instant) => {
        const actor = context.base(partner, instant);
        const local = actor?.bones && rigSite(rig, actor.bones, on.site);
        const to: Vector | null = placeOf(at, row.performer, instant);
        return actor && local && to ? { from: Rigid.preparePoint(actor.root)(local.position), to, within: 0 } : null;
      });
      if (bearer !== row.performer) pull(touch.value, row.performer, (
        instant,
      ) => {
        const arm = armOf(row.performer, effector.side, instant);
        const to: Vector | null = placeOf(at, row.performer, instant);
        return arm && to && { from: arm.root, to, within: arm.length };
      });
    }
  }
  return pulls;
}

/** Whether a bone hangs on an elbow or a hip, so that the trunk alone does not bring it to a place. */
function onLimb({ parents }: IRig, bone: Bone): boolean {
  for (let at: Bone | null | undefined = bone; at; at = parents.get(at))
    if (at.endsWith("LowerArm") || at.endsWith("UpperLeg")) return true;
  return false;
}
