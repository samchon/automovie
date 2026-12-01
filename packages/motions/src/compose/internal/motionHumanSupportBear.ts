import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionSlot,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";

/*
 * `AutoMovieMotionHumanBearing.bear`: a body part brought onto a surface and
 * bearing there over a window.
 *
 * A hand or a foot is carried there by `Reach.arm`/`Reach.leg`, its goal the
 * surface's frame with the contact free to slide in the surface's plane (a
 * slab about its +Y). A held prop's point (a cane's tip, a crutch's foot) is
 * carried there by the arm that holds the prop, and its bearing is recorded on
 * that hand. Any other part (the seat bones, the back, a knee, a forearm, an
 * elbow, the head) bears where the base puts it: this part writes no channel
 * for it, and the base or an earlier part must bring it there. A worn prop's
 * point is refused: bear the segment that wears it.
 * The part adds one contact window over the bearing window on the support the
 * target names, and a slot claim when the target is an entity's site, in the
 * role the bearing part plays. The supports `replaces` names are released at
 * the bearing's opening, after it bears; when the bearing itself ends inside
 * the action and every entry support is among those replaced, the body would
 * be left with none, which is refused.
 */
export function motionHumanSupportBear(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBearing.IBear<string>,
): IAutoMovieMotionHumanAuthoring.IPart {
  const duration: number = props.phases.duration;
  const from: number = props.phases.at(props.from);
  const to: number =
    props.to === undefined ? duration : props.phases.at(props.to);
  const part: IAutoMovieMotionHumanContactWindow["part"] = windowPart(
    context,
    props.effector,
  );
  if (props.to !== undefined && props.replaces !== undefined) {
    const released: ReadonlySet<string> = new Set(
      props.replaces.map(
        (
          effector: IAutoMovieMotionHumanEffector,
        ): IAutoMovieMotionHumanContactWindow["part"] =>
          windowPart(context, effector),
      ),
    );
    if (
      context.entry.supports.length !== 0 &&
      context.entry.supports.every(
        (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          released.has(support.part),
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "replaces",
        value: props.replaces,
        reason:
          "the bearing ends inside the action and replaces every support, leaving the body unsupported",
        fix: "keep a support it does not replace, or let it bear past the action",
      });
  }
  // A flat palm may turn about its own normal on the surface (the hand's
  // frame, as every freedom's vectors are); a sole is held whole. A bearing
  // palm presses into its surface, so it opposes the target's +Y whatever the
  // target's type (a body place's or a surface's default would align them).
  const goal: IAutoMovieMotionHumanEffectorGoal =
    props.effector.type === "hand"
      ? {
          effector: props.effector,
          target: props.target,
          align: "contact",
          freedom: {
            type: "slab",
            normal: AutoMovieEngineVector3.normalize(
              HumanHand.offset(
                context.body,
                props.effector.side,
                "palm",
                "flat",
              ).normal,
            ),
          },
        }
      : { effector: props.effector, target: props.target };
  // A held prop's point is carried there by the arm that holds it.
  const arm: AutoMovieHumanSide | null =
    props.effector.type === "hand"
      ? props.effector.side
      : props.effector.type === "held"
        ? holdingSide(context, props.effector)
        : null;
  const limb: IAutoMovieMotionHumanAuthoring.IPart | null =
    arm !== null
      ? AutoMovieMotionHumanReach.arm(context, {
          phases: props.phases,
          side: arm,
          // A bearing palm lies flat on its surface; a holding hand keeps
          // its grip.
          ...(props.effector.type === "hand" ? { shape: "flat" as const } : {}),
          stages: [
            {
              type: "goal",
              goal,
              at: props.from,
              ...(props.to === undefined ? {} : { until: props.to }),
            },
          ],
          // A hand that lets go goes back to where the act holds it.
          ...(props.to === undefined ? {} : { back: "end" }),
        })
      : props.effector.type === "foot"
        ? AutoMovieMotionHumanReach.leg(context, {
            phases: props.phases,
            side: props.effector.side,
            stages: [
              {
                type: "goal",
                goal,
                at: props.from,
                ...(props.to === undefined ? {} : { until: props.to }),
              },
            ],
          })
        : null;
  // The bearing writes no channel of its own: its window is held without
  // claiming one, beside the limb's.
  const contact: IAutoMovieMotionHumanContactWindow = {
    part,
    kind: windowKind(props.effector),
    from: from / duration,
    to: to / duration,
    support: supportOf(context, props.target),
  };
  const site: IAutoMovieMotionFrameTargetSite | null = siteOf(props.target);
  const claims: IAutoMovieMotionSlot.IClaim[] =
    site === null
      ? []
      : [
          {
            entity: site.entity ?? context.subject,
            site: site.site,
            role: roleOf(props.effector),
            holder: {
              entity: context.subject,
              effector: part === "seat" ? "pelvis" : part,
            },
            from,
            to: props.to === undefined ? Infinity : to,
          },
        ];
  return {
    primitives: limb?.primitives ?? [],
    modifiers: limb?.modifiers ?? [],
    events: limb?.events ?? [],
    claims: [...(limb?.claims ?? []), ...claims],
    defaults: limb?.defaults ?? [],
    leans: limb?.leans ?? [],
    attachments: limb?.attachments ?? [],
    contacts: [...(limb?.contacts ?? []), contact],
  };
}

/*
 * The contact-window part a bearing effector's contact is recorded on: the
 * body part itself, or for a held prop's point the hand holding the prop,
 * through which its bearing reaches the body. A worn prop's point is refused,
 * since the entry records which hand holds a prop but not which segment wears
 * one.
 */
function windowPart(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffector,
): IAutoMovieMotionHumanContactWindow["part"] {
  switch (effector.type) {
    case "hand":
      return `${effector.side}Hand`;
    case "foot":
      return `${effector.side}Foot`;
    case "pelvis":
      return "seat";
    case "back":
      return "back";
    case "chest":
      return "chest";
    case "head":
      return "head";
    case "knee":
    case "shin":
      return `${effector.side}LowerLeg`;
    case "elbow":
    case "forearm":
      return `${effector.side}LowerArm`;
    case "held":
      return `${holdingSide(context, effector)}Hand`;
    case "worn":
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "effector",
        value: effector,
        reason: `a point of the worn ${effector.prop} bears where the segment wearing it is`,
        fix: "bear the segment that wears it: the hand for a glove, the forearm for a strapped shield",
      });
  }
}

/*
 * The hand holding a held prop at the entry, refused when neither does.
 */
function holdingSide(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffectorHeld,
): AutoMovieHumanSide {
  if (context.entry.holds.left === effector.prop) return "left";
  if (context.entry.holds.right === effector.prop) return "right";
  throw new AutoMovieMotionHumanRefusal({
    kind: "participant",
    axis: "effector.prop",
    value: effector.prop,
    reason: `neither hand holds ${effector.prop} when the act begins`,
    fix: "take the prop into a hand before the act, or bear the hand itself",
  });
}

function windowKind(
  effector: IAutoMovieMotionHumanEffector,
): IAutoMovieMotionHumanContactWindow["kind"] {
  if (effector.type === "foot") return "plant";
  if (effector.type === "pelvis") return "seat";
  return "bear";
}

/*
 * The slot role a bearing part plays on a site.
 */
function roleOf(
  effector: IAutoMovieMotionHumanEffector,
): IAutoMovieMotionSlot.Role {
  switch (effector.type) {
    case "hand":
      return "grip";
    case "foot":
      return "foot";
    case "pelvis":
      return "seat";
    case "back":
      return "back";
    case "knee":
      return "knee";
    case "shin":
    case "elbow":
    case "forearm":
    case "head":
    case "chest":
    case "held":
    case "worn":
      // A prop's point pressed on the site leans on it, as a cane's tip or a
      // crutch's foot does on a step.
      return "lean";
  }
}

/*
 * The entity site a target names through any offsets, or null.
 */
function siteOf(
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionFrameTargetSite | null {
  if (target.type === "site") return target;
  if (target.type === "offset") return siteOf(target.of);
  return null;
}

/*
 * The frame a contact bears on, from the target's innermost reference: a
 * prop's site or root is that prop, a performer's link or site that person,
 * anything else the ground under it.
 */
function supportOf(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionHumanContactWindow.ISupport {
  if (target.type === "offset") return supportOf(context, target.of);
  if (
    target.type === "site" ||
    target.type === "root" ||
    target.type === "link"
  ) {
    const entity: string = target.entity ?? context.subject;
    // A person's link is a humanoid bone, a site a body region, the root the hips.
    if (isPerformer(context, entity))
      return target.type === "site"
        ? {
            kind: "person",
            subject: entity,
            type: "region",
            region: target.site as AutoMovieHumanoidRegion,
          }
        : {
            kind: "person",
            subject: entity,
            type: "bone",
            bone: (target.type === "link"
              ? target.link
              : "hips") as AutoMovieHumanoidBone,
          };
    return target.type === "site"
      ? { kind: "prop", subject: entity, point: target.site, carries: false }
      : { kind: "prop", subject: entity, carries: false };
  }
  return { kind: "ground" };
}

function isPerformer(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): boolean {
  try {
    context.performer(subject);
    return true;
  } catch {
    return false;
  }
}
