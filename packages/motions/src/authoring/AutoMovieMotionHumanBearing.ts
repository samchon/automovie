import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInfluence,
  IAutoMovieMotionSlot,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanBearingCouple } from "../internal/assisted-transitions/motionHumanBearingCouple";
import { prepareResolveHumanTrunk } from "../internal/trunk-pose/prepareResolveHumanTrunk";
import { joinHumanParts } from "../internal/part-composition/joinHumanParts";
import { prepareHumanCurve } from "../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { prepareHumanTrackBase } from "../internal/prepared-tracks/prepareHumanTrackBase";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../posture/internal/HumanHand";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import * as humanFrameScope from "../internal/reference-frames/humanFrameScope";
import { humanInfluenceKeys } from "../internal/motion-influence/humanInfluenceKeys";
import { prepareHumanBeneath } from "../internal/reference-frames/prepareHumanBeneath";

/**
 * Supports that bear the body: a body part on a surface, a body borne on other
 * performers, and a chest yielding under another's hands.
 *
 * A new support bears before the support it replaces is released, so the body
 * is never left unsupported (motion laws, contacts.md "Windows and support
 * frames"). A support on an affordance claims its slot for its window, and a
 * body borne on others is solved once for the whole group, so every role's
 * law reads one record.
 */
export namespace AutoMovieMotionHumanBearing {
  /**
   * Yield the chest wall along its surface normal under a moving contact.
   *
   * Preparation binds the actor's chest site to its bone. Other references
   * calibrate the sternum's pressed plane at `start`. The track reads the
   * pressing frame live and clamps its penetration along the site's −Y
   * to `[0, depth]`. The phase influence fades the deformation.
   *
   * The compression reader uses the signed plane distance in three.js
   * `55ac1a2`, `src/math/Plane.js`, with the plane attached to the bone.
   *
   * @param context The occurrence's context.
   * @param props The phases, the chest site, the pressing contact, the depth
   *   and the window.
   * @returns One compression track and its `compress.limit` default use.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `depth` or `end` for
   *   a nonpositive depth or empty window, `reach` on `depth` above the
   *   body's compression limit, or `participant` on `by` for a missing contact.
   */
  export function compress<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBearing.ICompress<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    if (!(props.depth > 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "depth",
        value: props.depth,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit: "m",
          open: "minimum",
        },
        reason: `the chest cannot yield ${props.depth} m`,
        fix: "give a positive depth in metres",
      });
    const limit: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "compress.limit" });
    const most: number = limit.value * context.body.measure.chestDepth;
    if (props.depth > most)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "depth",
        value: props.depth,
        feasible: { kind: "range", minimum: 0, maximum: most, unit: "m" },
        reason: `the chest yields at most ${most.toFixed(3)} m`,
        fix: "give a depth within the chest's yield",
      });

    const influence: IAutoMovieMotionInfluence = props.phases.influence({
      start: props.start,
      end: props.end,
    });
    const start: number = influence.start;
    try {
      AutoMovieMotionHumanFrame.prepareAt(context, { target: props.by })(start);
    } catch (error: unknown) {
      if (
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind !== "participant" &&
        error.kind !== "affordance"
      )
        throw error;
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "by",
        value: props.by,
        reason: error instanceof Error ? error.message : String(error),
        fix: "name a pressing contact the performance places",
      });
    }

    const site: IAutoMovieMotionFrameTargetSite | null = siteOf(props.site);
    const own: IAutoMovieHumanoidSurfaces.IFrame | undefined =
      site !== null && (site.entity ?? context.subject) === context.subject
        ? humanFrameScope.surface(context.body, site.site)
        : undefined;
    const bone: AutoMovieHumanoidBone =
      own?.bone ?? context.body.surfaces.regions.sternum.bone;
    let point: IAutoMovieVector3;
    let inward: IAutoMovieVector3;
    if (own !== undefined && props.site.type === "site") {
      point = { ...own.point };
      inward = AutoMovieEngineVector3.scale(own.normal, -1);
    } else {
      const pressed: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
        context,
        { target: props.site },
      )(start);
      const carried: IAutoMovieRigidTransform =
        AutoMovieMotionHumanFrame.prepareAt(context, {
          target: { type: "link", link: bone },
        })(start);
      const local: IAutoMovieRigidTransform =
        AutoMovieEngineRigidTransform.prepareRelative(carried)(pressed);
      point = local.position;
      inward = AutoMovieEngineQuaternion.rotateVector(local.rotation, {
        x: 0,
        y: -1,
        z: 0,
      });
    }
    const input: string = `bearing.compress ${props.start}-${props.end}`;
    return prepareHumanPart({
      tracks: [
        {
          ...prepareHumanTrackBase(humanInfluenceKeys(influence)),
          type: "compression",
          input,
          bone,
          point,
          inward,
          depth: prepareHumanCurve({
            type: "scalar",
            keys: [{ type: "stop", time: start, value: props.depth }],
          }),
        },
      ],
      inputs: [{ name: input, target: props.by }],
      defaults: [limit.use],
    });
  }

  /**
   * Put a body part on a surface and let it carry weight there over a window:
   * the sitting bones on a chair or a partner's lap, the back against a wall, a
   * forearm on a table, a knee on the floor, a hand flat on a desk, a foot on a
   * step.
   *
   * Use it for any part that bears on something. A hand that closes round a
   * handle or a bar is a grip (`Grip`); a body carried by another person is
   * `couple`; a body carried by a moving seat or deck is
   * `AutoMovieMotionHumanBase.ride`.
   *
   * Inputs: `effector`, the bearing part (a hand, a foot, the pelvis, the back,
   * a knee, an elbow, a forearm, the head, or a point of a held prop such as a
   * cane's tip); `target`, the surface's frame, `+Y` out of it (an entity's
   * site claims that site); `phases`, the act's phases; `from`, the instant it
   * bears from; `to`, the instant it lets go (absent: it bears past the
   * action); `replaces`, the supports it takes over, released once it bears
   * (absent: none); `load`, the weight it bears (absent: none declared).
   *
   * Result: a part. A hand or a foot is brought onto the surface by
   * `AutoMovieMotionHumanReach` (its limb's channels, defaults and any trunk
   * lean are that owner's), a flat palm free to turn about its own normal on
   * the surface and a sole held whole. A held prop's point is brought there by
   * the arm holding the prop, and its bearing is recorded on that hand. Any
   * other part writes no channel: the base or an earlier part must bring it
   * there. The part adds one contact window on the surface over the bearing
   * window, and, on an entity's site, a claim in the part's role (`seat`,
   * `back`, `knee`, `foot`, `grip`, or `lean` for an elbow, a forearm, the head
   * or a held prop's point). With `load`, the window declares the weight the
   * part bears as its `load`, a share of body weight: the named segments'
   * share of body mass times `share`, or, for `lean`, the head, arms and
   * trunk's share times the tangent of the trunk's lean at `from`.
   *
   * Refusals:
   *
   * - `base` (axis `replaces`): the bearing ends inside the action while it
   *   replaces every support the body entered on, leaving none; keep one, or
   *   let it bear past the action;
   * - `reach` (axis `target`): the hand or foot cannot reach the surface from the
   *   base; move the base closer;
   * - `affordance` (axis `target`): another holder occupies the site over the
   *   window; choose another site or time;
   * - `participant` (axis `effector.prop`): neither hand holds the prop whose
   *   point bears; take it into a hand first, or bear the hand itself;
   * - `parameter` (axis `effector`): a worn prop's point, whose wearing segment
   *   the entry does not record; bear that segment (the hand for a glove, the
   *   forearm for a strapped shield).
   *
   * Variation: a hand's or foot's path varies with skill and seed as
   * `AutoMovieMotionHumanReach` varies it; the contact and claim do not.
   *
   * Source: the supports rule of the motion laws (a new support bears before
   * the one it replaces is released), and the occupancy ledger
   * (`AutoMovieEngineMotionSlot.prepareAdmit`); segment masses for `load` (Winter
   * 2009, Biomechanics and Motor Control of Human Movement, Table 4.1).
   *
   * @param context The occurrence's context.
   * @param props The body part, the surface, the window, the supports it
   *   replaces and the load.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `base`, `reach`, `affordance`,
   *   `participant` or `parameter`, as above.
   */
  export function bear<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBearing.IBear<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const duration: number = props.phases.end;
    const start: number = props.phases.time(props.start);
    const load: number | undefined =
      props.load === undefined
        ? undefined
        : bearingLoad(context, props.load, start);
    const end: number =
      props.end === undefined ? duration : props.phases.time(props.end);
    const part: IAutoMovieMotionHumanContactWindow["part"] = windowPart(
      context,
      props.effector,
    );
    if (props.end !== undefined && props.replaces !== undefined) {
      const released: readonly IAutoMovieMotionHumanContactWindow["part"][] =
        props.replaces.map(
          (
            effector: IAutoMovieMotionHumanEffector,
          ): IAutoMovieMotionHumanContactWindow["part"] =>
            windowPart(context, effector),
        );
      if (
        context.entry.supports.length !== 0 &&
        context.entry.supports.every(
          (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
            released.includes(support.part),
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
    // palm presses into its surface, so it opposes the target's +Y whatever
    // the target's type (a body place's or a surface's default would align
    // them).
    const goal: IAutoMovieMotionHumanEffectorGoal =
      props.effector.type === "hand"
        ? {
            effector: props.effector,
            target: props.target,
            align: "contact",
            freedom: {
              type: "slab",
              normal: AutoMovieEngineVector3.normalize(
                HumanHand.prepareOffset(
                  context.body,
                  props.effector.side,
                  "palm",
                  "flat",
                )().normal,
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
    const limbs: readonly IAutoMovieMotionHumanPreparedPart[] =
      arm !== null
        ? [
            AutoMovieMotionHumanReach.arm(context, {
              phases: props.phases,
              side: arm,
              // A bearing palm lies flat on its surface; a holding hand keeps
              // its grip.
              ...(props.effector.type === "hand"
                ? { shape: "flat" as const }
                : {}),
              stages: [
                {
                  type: "goal",
                  goal,
                  start: props.start,
                  ...(props.end === undefined ? {} : { end: props.end }),
                },
              ],
              // A hand that lets go goes back to where the act holds it.
              ...(props.end === undefined ? {} : { back: "end" as Instant }),
            }),
          ]
        : props.effector.type === "foot"
          ? [
              AutoMovieMotionHumanReach.leg(context, {
                phases: props.phases,
                side: props.effector.side,
                stages: [
                  {
                    type: "goal",
                    goal,
                    start: props.start,
                    ...(props.end === undefined ? {} : { end: props.end }),
                  },
                ],
              }),
            ]
          : [];
    const site: IAutoMovieMotionFrameTargetSite | null = siteOf(props.target);
    // The bearing writes no channel of its own: its window is held without
    // claiming one, beside the limb's.
    return joinHumanParts([
      ...limbs,
      prepareHumanPart({
        contacts: [
          {
            part,
            kind: windowKind(props.effector),
            start: start / duration,
            end: end / duration,
            support: supportOf(context, props.target),
            ...(load === undefined ? {} : { load }),
          },
        ],
        claims:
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
                  start: start,
                  end: props.end === undefined ? Infinity : end,
                },
              ],
      }),
    ]);
  }

  /**
   * One role of a body borne on others: a person carried on the back, in the
   * arms or over a shoulder, dragged, walked between two helpers, or seated on
   * two bearers' clasped hands. Every role's law calls it with its own role and
   * the same key.
   *
   * Use it whenever a performer's weight rests on other performers. A body on a
   * moving seat or deck is `AutoMovieMotionHumanBase.ride`; a part bearing on a
   * surface is `bear`. Getting the body up onto its bearer and down again is
   * part of this command: name `reach` and `back`.
   *
   * Inputs: `role`, the role this law performs; `partners`, each role's
   * performer (a `second` helper only for a body walked between two); `key`,
   * the borne body's key on the first bearer (where it rests, its turn, tip and
   * legs, the bearer's holds and their nearer fallbacks, the clinging hands, a
   * drag's floor contact, a lift's rise; a hold grips a borne region, the other
   * bearer's wrist or the bearer's own other wrist for a hand seat, the last
   * two optionally under a borne region they close beneath); `secondKey`, its
   * key on the second helper; `extra`, kilograms the borne person carries
   * besides their body (absent: none); `phases`, the act's phases; `from` and
   * `to`, the instants the body rests on its bearers; `reach` and `back`, the
   * instants a bearer's hands leave for their holds and are back at rest, and
   * the borne body's lift begins and its set-down ends (absent: `from` and
   * `to`, no lift or set-down); `down`, how the body is set down, on its feet
   * or lying on a side (absent: on its feet).
   *
   * The group is solved once, as a pure function of the bodies and the keys:
   * the borne key pose placed with its resting region on the bearer's region
   * and turned so its held regions come nearest the bearer's hands; its legs
   * and a lone bearer's stance (trunk inclination and knee lowering) changed
   * least so every hold lies within its arm, a described grip giving way to a
   * nearer one only where it is out of reach; then each contact's share of the
   * borne weight, the least-norm vertical reactions that put the borne centre
   * of mass over the supports with none of them a pull. A hand locked under a
   * borne region (a grip's `at`) is one of those supports, that region resting
   * on its palm. A key that names no resting region is a hand seat: the body
   * rests on its locked hands alone and touches neither bearer's trunk, as the
   * MD0001 seats carry it on the bearers' arms. Nothing is fitted then: both
   * bearers stand upright, each locked palm at the hands' carrying reach before
   * its bearer (the upper arm hanging and the forearm raised by the
   * `carry.elbow` default, which the part reports), and the key pose is moved
   * so the regions the locks carry lie on those palms in the least squares, the
   * second bearer standing turned to its key's heading with its palms under its
   * locks. The record is kept by the performance's meeting, so whichever role
   * plans first, every role reads it.
   *
   * Result: a part. The borne part writes the whole body in three spans. The
   * lift, `[reach, from]`, settles the body from its entry posture onto the
   * ride (`AutoMovieMotionHumanBase.settle` in the first bearer's resting bone,
   * read live) through one via point the `lift.height` default above where it
   * will ride, so it goes over the bearer, never through; the part reports that
   * default. The ride, `[from, to]`, keeps the body on the first bearer's
   * resting bone at the key offset, read live at every second, so it cannot lag
   * a turning bearer; its contact windows carry each contact's load share on
   * its bearer or the floor. The set-down, `[to, back]`, settles the body from
   * the ride into its own entry posture, standing on the floor straight below
   * where it rode, in the first bearer's root frame and with no via point; the
   * ride's movement fades out as the stand fades in. With `down` lying, the
   * set-down lays the body at rest on the floor along the heading it rode, its
   * root a half chest depth up on its back or front and a half shoulder width
   * up on a side, through one via point that brings the hips to the floor's
   * height at mid-window while the trunk is still half upright, so the body
   * slides down the bearer's thigh and the head reaches the floor last, and the
   * part ends the act lying (`ends: { kind: "lying" }`), so the next action
   * enters from the floor. With `reach` or `back` absent, that span is left out and the body only rides. A
   * bearer's part lays each holding palm on its held region in that bone's
   * frame from `reach` to `back`, shapes the hand as the hold asks, and adds
   * the palm's grip window. A hand clasped on the other bearer, or on its own
   * other wrist, closes palm up beneath the borne region the grip names, where
   * the key places it, so both bearers' hands meet there; without one it holds
   * the region where it lies with its bearer standing. Either way the place is
   * fixed in the frames both bearers keep, so neither reads the other live.
   * Each clasp adds a grip window on the other bearer over the hold, so both
   * bearers declare it from their sides, and an own grip a window on the
   * bearer's other arm: the two-hand seat (US Army MD0001 §2-21: "Each bearer
   * passes one arm under the casualty's back and the other arm under the
   * casualty's thigh … grasp each other's wrists securely") and the four-hand
   * seat (§2-22: "Each bearer grasps his own left wrist with his right hand and
   * grasps the other bearer's right wrist with his left hand"). A lone first
   * bearer also takes the key stance and tips about its feet by the pair's
   * balance, which rises over the reach and falls
   * after the release. Two helpers keep their own stances.
   *
   * Refusals:
   *
   * - `parameter` (axis `partners.<role>`): this law's performer is not the
   *   role's; (axis `secondKey` or `partners.second`): a second helper without
   *   its key, or a key without the helper; (axis `key.holds[i].grips` or
   *   `secondKey.holds[i].grips`): a hand clasped on its own bearer, or on
   *   another bearer when there is none; (axis `key.holds[i].grips.region`): a
   *   hand gripping its own wrist; (axis `key.rests` or `secondKey.rests`): a
   *   key that names no resting region and locks no hand under the body; (axis
   *   `reach`, `to` or `back`): the window's instants out of order; (axis
   *   `extra`): a negative extra load;
   * - `participant` (axis `partners.<role>`): a named performer is not in the
   *   scene;
   * - `reach` (axis `key.holds`): no stance and borne legs within their ranges
   *   bring the held regions within the bearer's arms by any grip of the key;
   * - `participant` (axis `extra`): the borne moment about the bearer's base
   *   exceeds the bearer's own (`m d <= M h`), so no lean balances the pair.
   *
   * Variation: none of its own. The key is the law's, and the solve depends on
   * the bodies alone; the hands' paths vary as the arm planner varies them.
   *
   * Source: static equilibrium of a rigid body on point supports for the load
   * shares; the parent constraint at a key offset for the riding body, as a
   * held object keeps its offset in the hand; the two-hand and four-hand seat
   * carries of US Army MD0001 (Emergency Medical Care, §2-21 and §2-22) for the
   * clasped seat; the controlled lowering of a falling person (never caught or
   * held up: the helper behind, the body slid down the helper's thigh, the head
   * protected first) of Clinical Skills for Health Professionals §3.7 and the
   * UCSF catch-and-glide guide for the lying set-down.
   *
   * @param context The occurrence's context.
   * @param props The role, the performers, the keys, the extra load and the
   *   window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, `participant` or
   *   `reach`, as above.
   */
  export function couple<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBearing.ICouple<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return motionHumanBearingCouple(context, props);
  }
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
): IAutoMovieMotionHumanPreparedContact["part"] {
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

/** Measure the share of body weight assigned to the bearing contact. */
function bearingLoad(
  context: IAutoMovieMotionHumanActionContext,
  load: IAutoMovieMotionHumanBearing.ILoad,
  time: number,
): number {
  const model: IAutoMovieResolveCenterOfMass.IModel = context.body.massModel;
  if (load.type === "segments") {
    const share: number = AutoMovieMotionHumanRefusal.Bound.within(
      "load.share",
      load.share,
      0,
      1,
    );
    const mass: number = model.segments.reduce(
      (sum: number, segment: IAutoMovieResolveCenterOfMass.ISegment): number =>
        load.segments.includes(segment.bone) ? sum + segment.mass : sum,
      0,
    );
    if (mass === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "load.segments",
        value: load.segments,
        reason: "none of the named segments has mass in this body model",
        fix: "name one or more mass-bearing segments",
      });
    return (mass / model.mass) * share;
  }
  const { body }: IAutoMovieMotionHumanActionContext = context;
  // VRM 1.0 allows either chest bone to be absent and requires the spine.
  const upper: AutoMovieHumanoidBone =
    body.bones[AutoMovieEngineBoneIndex.upperChest]?.bone ??
    body.bones[AutoMovieEngineBoneIndex.chest]?.bone ??
    "spine";
  const posture: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(
    time,
  );
  const bones: IAutoMovieResolvedBones = prepareResolveHumanTrunk(body, [
    "hips",
    upper,
  ])(posture);
  const trunk: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    bones[AutoMovieEngineBoneIndex[upper]]!.worldPosition,
    bones[AutoMovieEngineBoneIndex.hips]!.worldPosition,
  );
  const upperMass: number = model.segments.reduce(
    (sum: number, segment: IAutoMovieResolveCenterOfMass.ISegment): number =>
      segment.bone.endsWith("Leg") ||
      segment.bone.endsWith("Foot") ||
      segment.bone.endsWith("Toes")
        ? sum
        : sum + segment.mass,
    0,
  );
  const share: number =
    trunk.y > 0
      ? ((upperMass / model.mass) * Math.hypot(trunk.x, trunk.z)) / trunk.y
      : Infinity;
  return AutoMovieMotionHumanRefusal.Bound.within("load", share, 0, 1);
}

/** Read the hand holding a prop at entry and refuse when neither does. */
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

/*
 * The kind of contact a bearing part makes: a foot plants, the pelvis sits,
 * anything else bears.
 */
function windowKind(
  effector: IAutoMovieMotionHumanEffector,
): IAutoMovieMotionHumanPreparedContact["kind"] {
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
    // A person's link is a humanoid bone, a site a body region, the root the
    // hips.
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

/*
 * Whether the performance places a performer of that subject.
 */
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
