import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineMotionProfile,
  AutoMovieEngineMotionSampling,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieAffordanceKind,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanOperateDrive,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionProfile,
  IAutoMovieMotionPropHold,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { operateDrive } from "../affordance/internal/operateDrive";
import { AutoMovieMotionHumanArmAngles } from "../compose/internal/AutoMovieMotionHumanArmAngles";
import { AutoMovieMotionHumanArmCarry } from "../compose/internal/AutoMovieMotionHumanArmCarry";
import { AutoMovieMotionHumanGripCandidates } from "../compose/internal/AutoMovieMotionHumanGripCandidates";
import { AutoMovieMotionHumanGripOn } from "../compose/internal/AutoMovieMotionHumanGripOn";
import { HumanCustody } from "../compose/internal/HumanCustody";
import { motionHumanGripChoice } from "../compose/internal/motionHumanGripChoice";
import { motionHumanOperate } from "../compose/internal/motionHumanOperate";
import { motionHumanReachTrajectory } from "../compose/internal/motionHumanReachTrajectory";
import { HumanGrip } from "../handling/internal/HumanGrip";
import { HumanPrehension } from "../handling/internal/HumanPrehension";
import { HumanPreshape } from "../handling/internal/HumanPreshape";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../posture/internal/HumanHand";
import { prepareHumanShapeBlend } from "../posture/internal/prepareHumanShapeBlend";
import { AutoMovieMotionHumanAuthoring } from "./AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHand } from "./AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSlot } from "./AutoMovieMotionHumanSlot";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { humanFrameScope } from "./internal/humanFrameScope";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";
import { alignHumanHandSurface } from "../posture/internal/alignHumanHandSurface";

/**
 * A hand that grips a site: reaches it, closes the digits on it, moves it
 * through stages, and opens; the grip resolved at a second; the freedom a
 * gripped site leaves; the width across a grasp; and a gripping hand that
 * drives a mechanism.
 *
 * A site is any entity's: a prop's affordance, or a performer's touch site (a
 * partner's palm in a handshake), whose colliders the closure reads. The digits
 * close on the solid, never authored. With `take`, the closure stores the
 * custody offset inverse(hand)·prop, so the prop travels with the hand until
 * `AutoMovieMotionHumanCustody` hands it on, sets it down or regrips it. Every
 * grip claims its site for the hand (`IAutoMovieMotionSlot`).
 */
export namespace AutoMovieMotionHumanGrip {
  /**
   * Bind one hand's grip socket for a round handle whose world frame changes
   * during an action. The handle wraps along local +X and faces along local -Y.
   * The grip meets the centre, or the shoulder's closest point along the finite
   * bar when `slide` is supplied. The returned target retains roll about the
   * bar when the fitted wrist cannot match the requested rotation.
   *
   * Prepare once, then pass the handle's current centre and rotation for each
   * sample. This supplies wrist geometry for a limb goal. The caller chooses
   * its bend, digit closure and contact window.
   *
   * Refusals: none. Skill and seed change nothing.
   *
   * Source: the socket bound once and read on live transforms, as Godot's
   * `BoneAttachment3D` binds a bone; the slide's point as Godot's
   * `Geometry3D.get_closest_point_to_segment` projects onto a segment.
   *
   * @param body The performer's body with its anatomical grip socket.
   * @param side The holding hand.
   * @returns A reader for a live handle's world centre, rotation and optional
   *   slide.
   */
  export function prepareCylinder(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (
    centre: IAutoMovieVector3,
    orientation: IAutoMovieQuaternion,
    slide?: IAutoMovieMotionHumanGrip.ICylinderSlide,
  ) => IAutoMovieMotionHumanGrip.ICylinderTarget {
    // Bind the fixed socket before reading live transforms, as Godot's
    // BoneAttachment3D does in _check_bind and on_skeleton_update.
    const socket = HumanHand.offset(body, side, "grip");
    const align = alignHumanHandSurface.prepare(socket);
    const contact: IAutoMovieVector3 = { ...socket.point };
    return (centre, orientation, slide) => {
      const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        orientation,
        { x: 1, y: 0, z: 0 },
      );
      let target: IAutoMovieVector3 = centre;
      if (slide !== undefined) {
        // Project and clamp to the bar's ends as in Godot Geometry3D's
        // get_closest_point_to_segment, using the bar's unit axis and centre.
        const half: number = slide.length / 2;
        const along: number = Math.max(
          -half,
          Math.min(
            half,
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.subtract(slide.shoulder, centre),
              axis,
            ),
          ),
        );
        target = AutoMovieEngineVector3.add(
          centre,
          AutoMovieEngineVector3.scale(axis, along),
        );
      }
      const rotation: IAutoMovieQuaternion = align({
        normal: AutoMovieEngineQuaternion.rotateVector(orientation, {
          x: 0,
          y: -1,
          z: 0,
        }),
        forward: axis,
      });
      return {
        point: AutoMovieEngineVector3.subtract(
          target,
          AutoMovieEngineQuaternion.rotateVector(rotation, contact),
        ),
        rotation,
        contact: { ...contact },
        freedom: {
          type: "cylinder",
          axis: AutoMovieEngineVector3.normalize(
            AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.inverse(rotation),
              axis,
            ),
          ),
        },
      };
    };
  }

  /**
   * A hand that reaches a site, closes on it at `at`, moves the held prop
   * through `stages`, and opens at `release`: a cup picked up, a door handle
   * taken, a partner's hand shaken, one's own wrist clasped.
   *
   * Use it for any hand that ends up holding something. For a hand that only
   * touches (a palm on a wall), use `AutoMovieMotionHumanReach.arm` with a
   * contact goal; for a prop the hand already holds,
   * `AutoMovieMotionHumanCustody`; for a hand that moves a mechanism it holds
   * (a knob turned, a door swung), `drive`.
   *
   * Inputs:
   *
   * - `target`: a prop's affordance (`entity` the prop, `site` its id), a
   *   partner's touch site (`entity` the partner, `site` a body region), or one
   *   of the performer's own regions (`entity` absent).
   * - `side`, the hand; `grip`, the grip kind (the affordance's own when absent,
   *   `power` on a body); `elbow`, as `AutoMovieMotionHumanReach.arm` takes
   *   it.
   * - `along`: on a round affordance with a declared length, where along it the
   *   hand takes it, 0 at its −X end and 1 at its +X end (the middle when
   *   absent); the hand's slide stays within the bar. `nearest` takes the
   *   point nearest the hand's shoulder at `from`, clamped to the bar's ends,
   *   as Godot's `Geometry3D.get_closest_point_to_segment` projects a point
   *   onto a segment (a hand taking a rail beside it).
   * - `use`: the later use the grasp is chosen for (a knife taken so its blade
   *   can cut, a hammer so its head can strike): among every turn about the
   *   handle and tilt about the approach, the grasp the arm reaches best whose
   *   grip also holds the tool presented ahead on the line of its use (grasps
   *   ranked by reachability, Miller et al. 2003). The hold records the use, so
   *   the next action reads it.
   * - `freedom`: what the closed hand may turn or slide on the site, in the
   *   closed hand's frame; the affordance's own (`freedom`) when absent, and
   *   `fixed` on a body.
   * - `beneath`: the act's base as the law builds it, which the reach's recourse
   *   judges the grasp's reach on (`IAutoMovieMotionHumanReach.IArm.beneath`);
   *   the entry posture when absent.
   * - `from`, the instant the arm leaves its entry (the action's start when
   *   absent); `at`, the instant the digits are closed on the site.
   * - `stages`: `AutoMovieMotionHumanReach.arm` stages in clock order. A stage
   *   timed before `at` moves the arm on its way to the grip (a ball the hand
   *   entered with, laid above a rim and let go before the hand takes the rim).
   *   After the closure, a goal stage whose effector is the gripped prop (`{
   *   type: "held", prop, site? }`) places that prop's point and the hand
   *   follows it rigidly through the grip just taken; the grasp is chosen where
   *   the arm also holds every such place on a fixed world frame. A first such
   *   stage that keeps the prop where it was closed on (a load phase) holds the
   *   grasp's own goal until its instant. A hand that enters holding another
   *   prop may grip once the act lets that prop go; the performance refuses a
   *   hand holding two props at once unless `digits` splits its digits.
   * - `release`, the instant the hand opens (held past the action when absent);
   *   `back`, the instant the arm is back at its entry angles after the release
   *   (it stays where it let go when absent).
   * - `digits`: `close`, the digits that close on this site, so one hand
   *   holds two props, the others keeping the prop they hold as the action
   *   enters, as MoveIt's `AttachedCollisionObject.touch_links` names the
   *   links an attached object may touch (every digit the grip kind closes
   *   when absent); `open`, `clear` for a preshape planned clear of the part
   *   along the approach, or `closure` for the closure opening the hand from
   *   the arm's leaving, fitted to the reach (`clear` when absent).
   * - `arrive`: `moving` for a site riding a moving support, met at `at` with
   *   the site's velocity and braked with it over the first stage after `at`,
   *   as Ruckig's `target_velocity` sets a non-zero target state; `still`
   *   when absent.
   * - `place`: where the prop is set down at the release, gripped and placed in
   *   one act (a hat lifted off and seated again, a garment taken from a peg
   *   and worn): the hand lays the prop's `via` site (its origin when absent)
   *   on the destination as its last stage, exactly as
   *   `AutoMovieMotionHumanCustody.place` does with `place.setback`'s straight
   *   last stretch, and the prop is worn, mounted or left at rest from the
   *   release.
   * - `take`: whether the prop travels with the hand past the action. A prop
   *   gripped with no `release` is taken unless `take` is false or the other
   *   hand holds it as the action enters (a supporting second hand; pass `take:
   *   true` to hand it over); a grip with a release, or on a body, is never
   *   taken.
   *
   * The arm reaches the grip as one planned trajectory
   * (`AutoMovieMotionHumanReach.arm`): the grip socket laid on the affordance
   * with the palm facing into the part along its approach and the wrapped axis
   * along the fingers, a body site met palm to site. The hand opens on the way
   * to the peak aperture for the grasped width (0.8 times the width plus 25 mm,
   * Smeets and Brenner 1999), peaking at the share of the transport the
   * defaults key `grip.preshapePeak` names (Jeannerod 1984), and the digits
   * close on the site's solids by `at` (`AutoMovieMotionHumanHand.close`, over
   * `grip.closure`, opening over `grip.open` at the release). A release leaves
   * from the displayed state, the site's velocity included, so the retraction
   * starts continuously.
   *
   * Result: the arm's primitive from `from` to `back` (or the action's end),
   * the hand's digit primitive and its preshape modifier
   * (`grip.preshape.<side>`, so both hands may grip in one act); the events
   * `grip` at `at` and `release` at the release, beside the digits'
   * `gripClosed` and `gripOpen`; a `grip` claim of the site for the hand from
   * `at` to the release (past the action without one), carrying the prop for a
   * take; a grip contact window over the same span, which carries the prop in
   * the hand only where the act attaches it there (a take, a placement, or a
   * stage after the closure whose effector is the gripped prop) and otherwise
   * leaves it where it stands (`carries: false`: a door's handle, a rail, a
   * second hand bracing a prop the other carries), as MoveIt attaches an object
   * to a link only on an explicit attach; for a take, a hold of the prop from
   * `at` with the closed fingers; for a placement, the wear or mount record
   * from the release; and the defaults read.
   *
   * Variation: through the reach (the aimed approach and its endpoint scatter),
   * and on a prop's site the preshape's peak aperture, whose safety margin over
   * the grasped width is a novice's wider (`grip.aperture`, read through
   * `AutoMovieMotionHumanVariation.quantity` and reported in the part's
   * `variations`). The closure itself, and any refusal, is a function of the
   * site and the body.
   *
   * @param context The occurrence's context.
   * @param props The site, the hand, the instants, the stages and the options.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `affordance` as `at`
   *   refuses a prop site (an affordance the prop does not declare, a prop with
   *   no solid, a grasp a digit would close inside); `parameter` on `take` for
   *   a take with a release or on a body: let the prop go through
   *   `AutoMovieMotionHumanCustody`, or grip without taking; `parameter` on
   *   `back` for a return with no release: release first; `parameter` on
   *   `place` for a placement with no release or of a body site: name the
   *   release, or grip a prop; `parameter` on `place.bond` for a tie on a prop
   *   that is not worn; the refusals of `AutoMovieMotionHumanCustody.place` for
   *   its destination; `parameter` on `stages[i].goal.effector` for a held line
   *   (`axis`) on the prop just gripped: lay the prop's point instead, or grip
   *   it in an earlier action; `parameter` on `use` for a use on a body site;
   *   `affordance` on `use` when no grasp the arm reaches also holds the tool
   *   presented for its use: grip another affordance or name another line; and
   *   the refusals of `AutoMovieMotionHumanReach.arm` and
   *   `AutoMovieMotionHumanHand.close`.
   * @todo Not implemented: `digits.close`, `arrive: "moving"` and
   *   `along: "nearest"` throw until their bodies land; without them the call
   *   works.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function on<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    if (props.digits?.close !== undefined)
      return pendingAuthoringMember(
        "AutoMovieMotionHumanGrip.on digits",
        [context, props],
      );
    if (props.arrive === "moving")
      return pendingAuthoringMember(
        "AutoMovieMotionHumanGrip.on arrive",
        [context, props],
      );
    if (props.along === "nearest")
      return pendingAuthoringMember(
        "AutoMovieMotionHumanGrip.on along nearest",
        [context, props],
      );
    const duration: number = props.phases.duration;
    const at: number = props.phases.at(props.at);
    const release: number | undefined =
      props.release === undefined ? undefined : props.phases.at(props.release);
    const reader: IAutoMovieMotionHumanPropReader | undefined =
      props.target.entity === undefined
        ? undefined
        : readProp(context, props.target.entity);
    const prop: string | undefined =
      reader === undefined ? undefined : props.target.entity;
    if (props.take === true && (release !== undefined || prop === undefined))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "take",
        value: true,
        reason:
          prop === undefined
            ? "a body site cannot be taken into custody"
            : "a taken prop cannot also be let go within the grip",
        fix: "let the prop go through AutoMovieMotionHumanCustody, or grip without taking",
      });
    if (props.back !== undefined && release === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "back",
        value: props.back,
        reason: "the arm cannot return while the hand still holds the site",
        fix: "name the release before the return",
      });
    if (
      props.place !== undefined &&
      (release === undefined || prop === undefined)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "place",
        value: props.place.target.type,
        reason:
          prop === undefined
            ? "a body site cannot be set down"
            : "a prop is set down where the hand lets it go, so a placement needs the release",
        fix:
          prop === undefined
            ? "grip a prop's site to place it"
            : "name the release at which the prop is set down",
      });
    if (props.place?.bond !== undefined && props.place.target.type !== "wear")
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "place.bond",
        value: props.place.target.type,
        feasible: { kind: "alternatives", values: ["wear"] },
        reason: "only a worn prop keeps a tie after it is placed",
        fix: "wear the prop to tie it, or drop the bond",
      });
    if (props.use !== undefined && prop === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "use",
        value: props.use.line,
        reason: "only a prop's grasp is chosen for a later use",
        fix: "grip a prop's affordance, or grip without use",
      });
    // A hand that enters holding another prop may grip once the act has let
    // that prop go (a throw, a placement): the performance reads the act's
    // custody timeline and refuses a hand holding two things at once.
    // A second hand joining a prop the other hand holds supports it unless
    // the author takes it (a pass from hand to hand).
    const take: boolean =
      prop !== undefined &&
      release === undefined &&
      (props.take ?? context.entry.holds[other(props.side)] !== prop);
    // The grip carries its prop in the hand only where the act attaches the
    // prop to it outright: a take, which keeps it past the action; a
    // placement, which sets it down at the release; or a stage after the
    // closure that moves the gripped prop itself. A grip that only holds a
    // site (a door's handle, a rail, a brace) leaves the prop where it stands,
    // as MoveIt attaches a world object to a link only on an explicit attach
    // and never on contact (moveit2 5399d2990c18,
    // `moveit_core/planning_scene/src/planning_scene.cpp`,
    // `PlanningScene::processAttachedCollisionObjectMsg`: `ADD` moves the
    // object onto the link by `RobotState::attachBody`, `REMOVE` returns it
    // to the world at its pose then).
    const moves = (
      stage: IAutoMovieMotionHumanReach.IStage<Instant>,
    ): boolean => {
      const effector: IAutoMovieMotionHumanEffector | undefined =
        stage.type === "goal" ? stage.goal.effector : stage.effector;
      return effector?.type === "held" && effector.prop === prop;
    };
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const peak: number = defaulted(context, "grip.preshapePeak", uses);
    const grasp: IGrasp =
      prop === undefined ? body(props) : affordance(context, props, prop, at);
    const start: number =
      props.from === undefined ? 0 : props.phases.at(props.from);
    // A placement lays the prop on its destination as the last stage, at the
    // release, the way a held prop is set down.
    // Stages before the closure move the arm on its way to the grip (a held
    // ball let go above a rim before the hand takes the rim); the rest move
    // the gripped prop after it.
    const given: readonly IAutoMovieMotionHumanReach.IStage<Instant>[] =
      props.stages ?? [];
    const before: readonly IAutoMovieMotionHumanReach.IStage<Instant>[] =
      given.filter(
        (stage: IAutoMovieMotionHumanReach.IStage<Instant>): boolean =>
          props.phases.at(stage.at) < at,
      );
    let after: readonly IAutoMovieMotionHumanReach.IStage<Instant>[] =
      given.filter(
        (stage: IAutoMovieMotionHumanReach.IStage<Instant>): boolean =>
          props.phases.at(stage.at) >= at,
      );
    // A held stage that keeps the prop where the hand closed on it (a load
    // phase) is the grasp held: the arm stays on the grasp's own goal until
    // that stage's instant, on the body that reached it, instead of reaching
    // for the same place again.
    let hold: Instant | undefined;
    while (
      prop !== undefined &&
      after.length !== 0 &&
      still(context, after[0]!, prop, at)
    ) {
      hold = after[0]!.at;
      after = after.slice(1);
    }
    const later: readonly IAutoMovieMotionHumanReach.IStage<Instant>[] =
      props.place === undefined
        ? after
        : [
            ...after,
            {
              type: "goal",
              goal: laid(context, grasp, prop!, props.place, at, uses),
              at: props.release!,
            },
          ];
    const attached: boolean =
      prop !== undefined &&
      (take || props.place !== undefined || after.some(moves));
    const until: Instant | undefined =
      later.length === 0 ? (props.release ?? hold) : hold;
    const stages: IAutoMovieMotionHumanReach.IStage<Instant>[] = [
      ...before,
      {
        type: "goal",
        goal: grasp.goal,
        at: props.at,
        ...(until === undefined ? {} : { until }),
      },
      ...later.map(
        (
          stage: IAutoMovieMotionHumanReach.IStage<Instant>,
          i: number,
        ): IAutoMovieMotionHumanReach.IStage<Instant> =>
          stage.type === "goal" &&
          stage.goal.effector.type === "held" &&
          stage.goal.effector.prop === prop
            ? {
                ...stage,
                goal: rigid(
                  context,
                  grasp,
                  stage.goal,
                  before.length + 1 + i,
                  at,
                ),
              }
            : stage,
      ),
    ];
    const reach: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanReach.arm(context, {
        phases: props.phases,
        side: props.side,
        stages,
        ...(props.from === undefined ? {} : { from: props.from }),
        ...(props.back === undefined ? {} : { back: props.back }),
        ...(props.elbow === undefined ? {} : { elbow: props.elbow }),
        ...(props.recourse === undefined ? {} : { recourse: props.recourse }),
        ...(props.beneath === undefined ? {} : { beneath: props.beneath }),
      });
    const close: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanHand.close(
        context,
        {
          phases: props.phases,
          side: props.side,
          target: props.target,
          ...(props.grip === undefined ? {} : { grip: props.grip }),
          at: props.at,
          ...(props.release === undefined ? {} : { until: props.release }),
        },
        props.digits?.open === "closure"
          ? { from: start, peak, joints: grasp.open }
          : undefined,
      );
    const site: string = props.target.site;
    const entity: string = props.target.entity ?? context.subject;
    const claim: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanSlot.claim(context, {
        phases: props.phases,
        entity,
        site,
        role: "grip",
        side: props.side,
        from: props.at,
        to: props.release ?? "after",
      });
    const window: IAutoMovieMotionHumanContactWindow = {
      part: `${props.side}Hand`,
      kind: "grip",
      from: at / duration,
      to: release === undefined ? 1 : release / duration,
      support:
        prop !== undefined
          ? {
              kind: "prop",
              subject: prop,
              ...(attached ? {} : { carries: false }),
            }
          : {
              kind: "person",
              subject: entity,
              type: "region",
              region: site as AutoMovieHumanoidRegion,
            },
    };
    return merged([
      reach,
      close,
      AutoMovieMotionHumanAuthoring.part({
        modifiers: props.digits?.open === "closure"
          ? []
          : [preshape(context, props.side, grasp, prop, start, at, peak)],
        events: [
          { name: "grip", share: at / duration },
          ...(release === undefined
            ? []
            : [{ name: "release", share: release / duration }]),
        ],
        claims: claim.claims.map((c) =>
          take ? { ...c, custody: "entity" as const } : c,
        ),
        defaults: [...uses, ...(grasp.defaults ?? [])],
        ...(grasp.variations === undefined
          ? {}
          : { variations: grasp.variations }),
        contacts: [window],
        attachments: take
          ? [
              {
                type: "hold",
                side: props.side,
                prop: prop!,
                from: at / duration,
                ...(grasp.fingers === undefined
                  ? {}
                  : { fingers: grasp.fingers }),
                ...(props.use === undefined ? {} : { use: props.use }),
              },
            ]
          : props.place === undefined
            ? []
            : HumanCustody.placed(
                context,
                prop!,
                props.place.target,
                props.place.bond,
                release! / duration,
              ),
      }),
    ]);
  }

  /**
   * Closes both hands on distinct points of one prop handle, then releases them
   * together. Use it to brace a long handle with two hands while another
   * performer or the scene carries the prop. For two distinct sites, use one
   * {@link on} per site; for a prop carried by one hand, use `Custody.move` with
   * its optional `support`.
   *
   * `left` and `right` are shares from 0 at the handle's -X end to 1 at +X.
   * Their separation in metres must make room for one hand breadth. The hands
   * approach from `from` (action start when absent), close at `at` and open at
   * `release`. `back` returns the arms to their entry angles when given. The
   * grip kind follows the handle unless `grip` gives one.
   *
   * Returns two grip contacts, one `grip` event and one `release` event, and
   * one slot claim for the performer as a whole. Both hands let go together.
   * Seed and skill change neither point nor window. The grip's ordinary
   * preshape still follows its own skill range. Stage the handle where both
   * arms reach from the same base; this grip does not recruit body recourse.
   *
   * Refuses on `target` if the site has no length, and on `right` if the given
   * shares leave too little room between the hands. Use a longer handle or move
   * the hands apart. Each individual grip can also refuse if its arm cannot
   * reach it or the hand cannot wrap the handle.
   *
   * Source: each hand's grasp as `on` makes it (the closure of Miller and
   * Allen 2004, the preshape of Smeets and Brenner 1999).
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function together<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.ITogether<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const entity: string = propOf(props.target);
    const site: string = props.target.site;
    const length: number | undefined = context
      .prop(entity)
      .prop.affordances?.find(
        (a: IAutoMovieAffordance): boolean => a.id === site,
      )?.length;
    if (length === undefined || length <= 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "target",
        value: site,
        reason: "two hands need a handle with a positive declared length",
        fix: "name the long handle both hands can share",
      });
    if (
      Math.abs(props.right - props.left) * length <
      context.body.measure.handBreadth
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "right",
        value: props.right,
        reason: "both hands need one hand breadth between their grip centres",
        fix: "move the hands farther apart or use a longer handle",
      });
    const left: IAutoMovieMotionHumanAuthoring.IPart = on(context, {
      ...props,
      side: "left",
      along: props.left,
      take: false,
      recourse: [],
    });
    const right: IAutoMovieMotionHumanAuthoring.IPart = on(context, {
      ...props,
      side: "right",
      along: props.right,
      take: false,
      recourse: [],
    });
    const slot: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanSlot.claim(context, {
        phases: props.phases,
        entity,
        site,
        role: "grip",
        from: props.at,
        to: props.release,
      });
    return {
      ...merged([left, right]),
      events: left.events,
      claims: slot.claims,
    };
  }

  /**
   * A hand holding a prop's affordance at one second: where the wrist goes, how
   * the hand is turned, how its digits close, and what it may turn freely, read
   * from the prop's displayed frame at that second.
   *
   * Use it in a law or an owner that places the hand itself, or that needs the
   * grasp to judge it (a carry's hold, a shared carry's second hand, a
   * set-down's last frame). For a hand that also reaches, holds through stages
   * and lets go, use `on`, which reads this at every second. For only the
   * freedom, use `freedom`.
   *
   * Inputs:
   *
   * - `target`: the affordance, as a site on a prop (`entity` the prop's subject,
   *   `site` the affordance id).
   * - `side`: the gripping hand.
   * - `grip`: the grip kind; the affordance's own `grip` when absent.
   * - `seconds`: seconds since the action's start, the instant the prop's frame
   *   is read at.
   *
   * Result (`IAutoMovieMotionHumanGrip.IHeld`):
   *
   * - `goal`: the wrist where the grip socket lies on the affordance point, the
   *   palm facing into the part along its approach and the wrapped axis along
   *   the fingers (the affordance kinds' frame convention). The contact is the
   *   grasped part's centre in the hand's rest frame, and the freedom is
   *   `freedom`'s. The elbow hint hangs a forearm's length below the wrist, so
   *   the arm planner bends the elbow down unless the law gives its own hint.
   * - `closure`: the digits closed on the prop's solids at that grasp by
   *   `AutoMovieMotionHumanHand.closed` (proximal to distal until each phalanx
   *   first touches, Miller and Allen 2004; the fingers before the thumb in a
   *   power grip, Napier 1956). Every gap is at least 0.
   * - `aperture`: the grasped width, metres, the opening the hand preshapes to on
   *   the way (Jeannerod 1984).
   * - `line`: for a grip whose freedom turns about the part's axis (a round bar
   *   or handle in a power or hook grip), that axis through the contact, in the
   *   hand's rest frame. None otherwise.
   * - `candidates`: absent. The grip asked is resolved as it is.
   *
   * Skill and seed change nothing: the grasp is a function of the prop's frame
   * and the body.
   *
   * @param context The occurrence's context.
   * @param props The site, the hand, the grip kind and the second.
   * @returns The resolved grip.
   * @throws {AutoMovieMotionHumanRefusal} With kind `reach`, axis `affordance`:
   *   for a site that names no prop, give the prop's subject as
   *   `target.entity`; for a prop that declares no such affordance, name one it
   *   declares; for a prop with no collider shapes, give the prop its shapes;
   *   and for a grasp where a closing digit would end inside the part, choose
   *   another grip kind or affordance.
   */
  export function at(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IAt,
  ): IAutoMovieMotionHumanGrip.IHeld {
    const subject: string = propOf(props.target);
    const wrist: number = context.body.measure.forearm;
    const read: AutoMovieMotionHumanGripOn.IHeld =
      AutoMovieMotionHumanGripOn.at(
        context,
        context.body,
        {
          subject,
          affordance: props.target.site,
          side: props.side,
          ...(props.grip === undefined ? {} : { kind: props.grip }),
          bend: { x: 0, y: 0, z: 0 },
        },
        context.start + props.seconds,
      );
    const goal: IAutoMovieHumanLimbGoal = {
      ...read.goal,
      bend: {
        x: read.goal.point.x,
        y: read.goal.point.y - wrist,
        z: read.goal.point.z,
      },
    };
    const closure: IAutoMovieMotionHumanGrip.ICloseResult =
      AutoMovieMotionHumanHand.closed(context.body, {
        side: props.side,
        grip: props.grip ?? read.target.grip,
        hand: { point: goal.point, rotation: goal.rotation! },
        colliders: read.target.colliders,
      });
    const inside: [string, number] | undefined = Object.entries(
      closure.gaps,
    ).find(
      ([, gap]: [string, number | undefined]): boolean => (gap ?? 0) < 0,
    ) as [string, number] | undefined;
    if (inside !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "affordance",
        value: props.target.site,
        feasible: null,
        reason: `the ${inside[0]} would close ${(-inside[1] * 1000).toFixed(1)} mm inside the part`,
        fix: "choose another grip kind or affordance",
      });
    const free: IAutoMovieMotionContactFreedom | undefined = goal.freedom;
    return {
      goal,
      closure,
      aperture: read.aperture,
      ...(free !== undefined &&
      (free.type === "cylinder" || free.type === "hook") &&
      goal.contact !== undefined
        ? { line: { point: goal.contact, axis: free.axis } }
        : {}),
    };
  }

  /**
   * The turns, and slides, a hand gripping a prop's affordance may take without
   * breaking its hold, read from the affordance alone.
   *
   * Use it to put the freedom on a goal of your own
   * (`IAutoMovieHumanLimbGoal.freedom`) when a law places the hand itself
   * rather than through `on`, which already applies it. To declare a freedom
   * the affordance does not imply (a palm on a ball, a phone on the ear), write
   * the `IAutoMovieMotionContactFreedom` directly.
   *
   * Inputs:
   *
   * - `target`: the affordance, as a site on a prop (`entity` the prop's subject,
   *   `site` the affordance id).
   * - `side`: the gripping hand.
   * - `grip`: the grip kind; the affordance's own `grip` when absent.
   *
   * Result, by the affordance and the grip:
   *
   * - A round section (`symmetry: "round"`) in a `power` grip: a `cylinder` about
   *   the affordance's +X, carried into the closed hand's frame. With a
   *   declared `length`, it slides along the bar by half of the length less the
   *   hand's breadth each way. Without one, it holds its place on the bar;
   * - A round section in a `hook` grip: a `hook` about +X. The bar may lie up to
   *   45 degrees off square across the fingers, about the palm's normal;
   * - A `surface`, `ledge` or `stack-top` with no grip kind of its own, under a
   *   flat palm: a `slab` free to spin the whole way round about the palm's
   *   normal;
   * - Anything else: `fixed`.
   *
   * Directions are in the hand's rest frame, as the goal reads them. The result
   * does not depend on the second, since the hand and the affordance turn
   * together. Skill and seed change nothing.
   *
   * The hook's diagonal follows rowing coaching practice (row2k, "The Grip";
   * British Rowing, "Get a grip", 2011): a sculler's forearm meets the handle
   * at about 40 to 45 degrees at the catch, with the fingers hooked and the
   * wrist flat.
   *
   * @param context The occurrence's context.
   * @param props The site, the hand and the grip kind.
   * @returns The freedom, in the hand's rest frame.
   * @throws {AutoMovieMotionHumanRefusal} With kind `reach`, axis `affordance`,
   *   for a site that names no prop: give the prop's subject as
   *   `target.entity`. Also for a prop that declares no such affordance: name
   *   an affordance the prop declares.
   */
  export function freedom(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IFreedom,
  ): IAutoMovieMotionContactFreedom {
    const subject: string = propOf(props.target);
    // The freedom is in the closed hand's frame, where it is the same at every
    // second, so the grip at the action's start is read.
    return (
      AutoMovieMotionHumanGripOn.at(
        context,
        context.body,
        {
          subject,
          affordance: props.target.site,
          side: props.side,
          ...(props.grip === undefined ? {} : { kind: props.grip }),
          bend: { x: 0, y: 0, z: 0 },
        },
        0,
      ).goal.freedom ?? { type: "fixed" }
    );
  }

  /**
   * The width across a grasp, metres: what an aimed approach to the grasp must
   * hit (`IAutoMovieMotionHumanPhasesAimed.target`), so the phases time the
   * reach by Fitts's law without the law measuring anything.
   *
   * Use it to size a reach-to-grasp phase before `on`. For a touch with no
   * grasp, give the aimed phase the contact tolerance instead.
   *
   * Inputs: `target`, a prop's affordance as a site (`entity` the prop, `site`
   * the affordance id); `side`, the hand; `grip`, the grip kind (the
   * affordance's own when absent).
   *
   * Result: for a prop with solids, the width of the grasped part across the
   * grip, read from its colliders at the action's start; for a prop with no
   * solids whose affordance is a mechanism, that mechanism's defaults key:
   * `grip.width.button` (a button, a trigger, a pedal), `grip.width.knob` (a
   * knob, a crank, a wheel), `grip.width.slider` or `grip.width.hinge`. Skill
   * and seed change nothing.
   *
   * @param context The occurrence's context.
   * @param props The target, the hand and the grip kind.
   * @returns The width, metres.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `target` for a target
   *   that is not a site of a prop: name the prop's affordance as a site;
   *   `reach` on `affordance` for an affordance the prop does not declare: name
   *   one it declares; `affordance` on `target` for a prop with no solids whose
   *   affordance names no mechanism: give the prop its shapes.
   */
  export function width(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IWidth,
  ): number {
    const target: IAutoMovieMotionFrameTarget = props.target;
    const reader: IAutoMovieMotionHumanPropReader | undefined =
      target.type === "site" && target.entity !== undefined
        ? readProp(context, target.entity)
        : undefined;
    if (target.type !== "site" || reader === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "target",
        value: target.type,
        feasible: { kind: "alternatives", values: ["site"] },
        reason: "only a prop's affordance has a width across the grasp",
        fix: "name the prop's affordance as a site with the prop as its entity",
      });
    const declared: IAutoMovieAffordance | undefined =
      reader.prop.affordances?.find(
        (a: IAutoMovieAffordance): boolean => a.id === target.site,
      );
    if (declared === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "affordance",
        value: target.site,
        feasible: {
          kind: "alternatives",
          values: (reader.prop.affordances ?? []).map(
            (a: IAutoMovieAffordance): string => a.id,
          ),
        },
        reason: `the prop ${target.entity} declares no affordance ${target.site}`,
        fix: "name an affordance the prop declares",
      });
    if ((reader.prop.shapes ?? []).length !== 0)
      return AutoMovieMotionHumanGripOn.at(
        context,
        context.body,
        {
          subject: target.entity!,
          affordance: target.site,
          side: props.side,
          ...(props.grip === undefined ? {} : { kind: props.grip }),
          bend: { x: 0, y: 0, z: 0 },
        },
        context.start,
      ).aperture;
    const mechanism: IAutoMovieMotionHumanDefault.Key | undefined =
      WIDTHS[declared.kind];
    if (mechanism === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "target",
        value: target.entity,
        reason:
          "the prop has no solid to measure and its affordance names no mechanism",
        fix: "give the prop its physical shapes",
      });
    return defaulted(context, mechanism, []);
  }

  /**
   * A gripping hand that drives a mechanism: pressed along the target's +Y,
   * turned about it, slid along it, or swung about a hinge line; and, when the
   * target resolves to a joint, that joint's travel on `profile`
   * (`IAutoMovieMotionDrive`), the hand holding the moving site.
   *
   * A turned knob is turned centred in the forearm's pronation range (Magermans
   * et al. 2005); a lid's knob, its axis within 45 degrees of vertical, is
   * taken from above; a crank's knob spins free on its pin while the hand
   * orbits with its attitude kept.
   *
   * Use it for a button pushed, a knob or a key turned, a drawer pulled, a door
   * or a lid swung: a hand that moves what it holds along the one path the
   * mechanism allows. For a hand that takes a prop and moves it freely, use
   * `on` with stages; for a joint no hand touches (a door swinging on after the
   * hand lets go), the prop's own law drives it.
   *
   * Inputs:
   *
   * - `target`: what is operated, any frame target; a prop's site whose
   *   articulation (`IAutoMovieAffordance`'s button, knob, slider, hinge and
   *   their kin) the move drives, or any other frame the hand moves alone.
   * - `effector`: the hand surface that operates it, a digit's tip for a button,
   *   the grip for a handle; the hand is `effector.side`.
   * - `mechanism`: `press`, pushed in against the target's +Y by `travel` metres
   *   (the articulation's own `travel` when absent); `turn`, turned
   *   right-handed about the target's +Y by `angle` degrees; `slide`, moved
   *   along the target's +X by `travel` metres; `swing`, swung right-handed
   *   about the hinge frame's +Y line by `angle` degrees, the hinge the prop's
   *   own hinge articulation when `hinge` is absent.
   * - `profile`: the travel over film seconds, in the mechanism's unit (metres or
   *   degrees) from where the mechanism rests at `at`; absent, the mechanism's
   *   amount on a minimum-jerk move from `at` to `until` (Flash and Hogan
   *   1985).
   * - `from`, the instant the arm leaves its entry (the action's start when
   *   absent); `at`, the instant the hand is on the target; `until`, the
   *   instant the move ends (the action's end when absent); `to`, the instant
   *   the arm is back at its entry angles (it stays when absent).
   *
   * The hand's goal at every second is its goal on the target at `at` carried
   * by the mechanism's rigid motion at that second's travel, so the hand stays
   * on the moving part exactly: along a line for a press or a slide (the driven
   * articulation's own line, such as a button slider's that crosses a panel,
   * when the target rides one; the target's axis otherwise), about the target's
   * own axis for a turn, and on the arc about the hinge line for a swing. The
   * arm plans the whole trajectory as one trajectory clear of the body. A grip
   * surface closes the digits on a site from `at`
   * (`AutoMovieMotionHumanHand.close`), opening at `until` when the arm
   * returns.
   *
   * Result: the arm's primitive from `from` to `to` (or the action's end); for
   * a grip on a site, the digits' primitive and a `grip` claim of the site for
   * the hand over the move; for a prop's articulation, the drive of that
   * articulation (`IAutoMovieMotionPropDrive`) from `at` to `until`, its travel
   * the articulation's state at the action's start plus the move's travel; the
   * events `drive` at `at` and `driven` at `until`.
   *
   * Variation: none; the move is the mechanism's.
   *
   * @param context The occurrence's context.
   * @param props The target, the hand surface, the mechanism, the profile and
   *   the instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `at`, `until` or `to`
   *   for instants out of clock order: name them in order; `parameter` on
   *   `mechanism.travel` for a press with no travel where the target's
   *   articulation states none: give the travel; `parameter` on `mechanism` for
   *   a move past the articulation's range, its feasible range named: move it
   *   less; `affordance` on `mechanism.hinge` for a swing whose target rides no
   *   hinge articulation: give the hinge frame; and the arm planner's refusal
   *   of a trajectory it cannot keep clear.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function drive<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IDrive<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const duration: number = props.phases.duration;
    const side: AutoMovieHumanSide = props.effector.side;
    const start: number =
      props.from === undefined ? 0 : props.phases.at(props.from);
    const at: number = props.phases.at(props.at);
    const until: number =
      props.until === undefined ? duration : props.phases.at(props.until);
    const to: number | undefined =
      props.to === undefined ? undefined : props.phases.at(props.to);
    ordered("at", start, at, false);
    ordered("until", at, until, false);
    if (to !== undefined) ordered("to", until, to, true);
    const site: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      {
        target: props.target,
        seconds: at,
      },
    );
    const driven: IDriven | undefined = articulation(context, props);
    const amount: number = mechanismAmount(props.mechanism, driven);
    if (driven !== undefined) ranged(driven, amount);
    const travel: (seconds: number) => number = traveled(
      context,
      props.profile,
      amount,
      at,
      until,
    );
    const linear: ((value: number, seconds: number) => IMotion) | undefined =
      straight(context, props, driven, amount, at);
    const motion: (value: number, seconds: number) => IMotion = moved(
      context,
      props.mechanism,
      site,
      driven,
      at,
      linear,
    );
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
    const nominal: motionHumanReachTrajectory.Read = motionHumanReachTrajectory.arm(
      context,
      {
        side,
        goal: { effector: props.effector, target: props.target },
        shape: "relaxed",
        opening: at,
        contact: at,
        back: 0,
        uses,
        variations,
      },
    );
    const end: number = to ?? duration;
    const arm: IAutoMovieMotionHumanPrimitive = AutoMovieMotionHumanArmCarry.carried(
      {
        body: context.body,
        side,
        from: start,
        to: end,
        rest: AutoMovieMotionHumanArmAngles.angles(context.entry.pose, side),
        goal: (
          posture: IAutoMovieMotionHumanPosture,
          seconds: number,
        ): IAutoMovieHumanLimbGoal =>
          carry(
            motion(travel(seconds), seconds),
            // The drive already follows the prop once the grip closes.
            nominal(
              posture,
              linear === undefined ? seconds : Math.min(at, seconds),
            ),
          ),
        weight: (seconds: number): number => {
          if (seconds <= start) return 0;
          if (seconds < at)
            return AutoMovieEngineMotionSampling.minimumJerkShare(
              (seconds - start) / (at - start),
            );
          if (to === undefined || seconds <= until) return 1;
          if (seconds >= to) return 0;
          return (
            1 -
            AutoMovieEngineMotionSampling.minimumJerkShare(
              (seconds - until) / (to - until),
            )
          );
        },
        span: { start, ready: at, relax: until, end },
      },
    );
    const gripped: boolean =
      props.target.type === "site" &&
      (props.effector.surface ?? "palm") === "grip";
    const parts: IAutoMovieMotionHumanAuthoring.IPart[] = [
      AutoMovieMotionHumanAuthoring.part({
        primitives: [arm],
        events: [
          { name: "drive", share: at / duration },
          { name: "driven", share: until / duration },
        ],
        defaults: uses,
        variations,
        attachments:
          driven === undefined
            ? []
            : [
                {
                  type: "drive",
                  prop: driven.prop,
                  articulation: driven.articulation,
                  from: at / duration,
                  to: until / duration,
                  travel: (seconds: number): number =>
                    driven.base + travel(seconds),
                },
              ],
      }),
    ];
    if (gripped && props.target.type === "site") {
      const target: IAutoMovieMotionFrameTargetSite = props.target;
      parts.push(
        AutoMovieMotionHumanHand.close(context, {
          phases: props.phases,
          side,
          target,
          at: props.at,
          ...(to === undefined || props.until === undefined
            ? {}
            : { until: props.until }),
        }),
        AutoMovieMotionHumanAuthoring.part({
          claims: AutoMovieMotionHumanSlot.claim(context, {
            phases: props.phases,
            entity: target.entity ?? context.subject,
            site: target.site,
            role: "grip",
            side,
            from: props.at,
            to:
              to === undefined || props.until === undefined
                ? "after"
                : props.until,
          }).claims,
        }),
      );
    }
    return merged(parts);
  }

  /**
   * Prepares a complete reach, operation and release with one operating hand.
   *
   * Use it for the stock approach and return around a button, knob, slider or
   * hinge stroke. Use {@link drive} to put a mechanism on an act's own clock.
   * For insertion, the held tool follows the socket's axis. A deep insertion
   * regrips when the holding hand would meet the socket's mouth.
   *
   * Use the target, travel and hinge conventions in
   * `IAutoMovieMotionHumanOperate.IParams`. Travels are in metres, turns and
   * swings in degrees. An omitted button travel is 5 mm. The right hand
   * operates unless `hand` is given. A standalone operation can lean to reach
   * its target. Over a carrier, the carrier keeps its trunk. `manner` scales
   * the phrase timing without changing the mechanism's travel or contacts. When
   * `manner.variation` is positive, skill and seed vary that timing.
   *
   * The plan includes `ready`, `strokeStart`, `stroke`, `strokeEnd` and `relax`
   * for a one-hand stroke. A driven articulation stays at its final travel
   * after release. A deep insertion reports its own regrip events. The stock
   * approach uses the aimed movement time of McIntosh et al. (2018). Knob turns
   * are centred in the forearm's pronation range (Magermans et al. 2005).
   *
   * @param context The occurrence's entering body and placed entities.
   * @param props The mechanism, hand and manner, with optional balance.
   * @returns The complete action plan, ready to return from a law's `plan`.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `kind` for a swing
   *   without a hinge. Name its hinge point or a handle that rides a hinge.
   *   `reach` on `target` when the mechanism exceeds the arm's supported lean,
   *   or on `at` when the carrier keeps a needed lean. Move nearer first or
   *   operate without the carrier. `parameter` on `mechanism.depth` when
   *   neither the insertion nor the socket gives a depth. Supply one or use a
   *   socket that declares it.
   */
  export function operate(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanOperate.IParams,
  ): IAutoMovieMotionHumanActionPlan {
    return motionHumanOperate.plan({ ...context, params: props });
  }

  /**
   * How long a mechanism's drive takes, seconds: the phase a law gives the move
   * between `drive`'s `at` and `until`, read without arithmetic.
   *
   * Use it to size that phase in `AutoMovieMotionHumanPhases.sequence`. A law
   * that times the move itself (to music, to a partner) states its own length
   * instead.
   *
   * Inputs: `mechanism`, the drive's mechanism. Result: the defaults key of its
   * kind, `drive.press`, `drive.turn`, `drive.slide` or `drive.swing`, whatever
   * its travel or angle. Refusals: none. Skill and seed change nothing.
   *
   * @param context The occurrence's context.
   * @param props The mechanism.
   * @returns Seconds.
   */
  export function duration(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IDuration,
  ): number {
    return defaulted(context, `drive.${props.mechanism.type}`, []);
  }

  /**
   * A hand gathering a soft prop: the fingers close into the cloth wherever
   * another part brings the hand, hold it, and let go.
   *
   * Use it for a cover drawn up over a body, a towel pulled off a rail, a
   * curtain drawn: a soft prop with no rigid site to grasp, whose nearest
   * particle binds to the hand while the grip lasts. A `reach` stage or a trace
   * of `AutoMovieMotionHumanReach.arm` moves the hand; for a rigid site the
   * digits close on, use `on`.
   *
   * Inputs: `prop`, the soft prop's subject; `side`, the hand; `from`, the
   * instant the fingers start to close (`at` when absent), so a hand brought
   * down onto cloth over a body arrives gathered; `at`, the instant the fingers
   * are closed in the cloth; `until`, the instant they let go.
   *
   * Result: one primitive claiming the hand's finger channel (`leftHand` or
   * `rightHand`) from `from` to `until`, a fist rising over the window's first
   * tenth and falling over its last (`AutoMovieMotionHumanHand.shape`); a
   * `grip` contact window on the prop over the same span, by which the soft
   * prop binds the particle nearest the hand's grip socket when the grip
   * closes. No event, slot claim or default: a soft prop has no site to claim.
   * Skill and seed change nothing.
   *
   * Source: the fist as `AutoMovieMotionHumanHand.shape` writes it; the
   * binding as MoveIt attaches an object to a link only on an explicit attach
   * (`AttachedCollisionObject`).
   *
   * @param context The occurrence's context.
   * @param props The phases, the hand, the prop and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `until` when it does
   *   not come after `at`, and on `at` when `from` comes after it: name the
   *   instants in order.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function soft<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.ISoft<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const duration: number = props.phases.duration;
    const at: number = props.phases.at(props.at);
    const until: number = props.phases.at(props.until);
    if (props.from !== undefined)
      ordered("at", props.phases.at(props.from), at, false);
    ordered("until", at, until, true);
    return merged([
      AutoMovieMotionHumanHand.shape(context, {
        phases: props.phases,
        side: props.side,
        shape: "fist",
        from: props.from ?? props.at,
        to: props.until,
      }),
      AutoMovieMotionHumanAuthoring.part({
        contacts: [
          {
            part: `${props.side}Hand`,
            kind: "grip",
            from: at / duration,
            to: until / duration,
            support: { kind: "prop", subject: props.prop },
          },
        ],
      }),
    ]);
  }
}

/**
 * The defaults key of the width a mechanism's affordance is grasped across, by
 * affordance kind.
 */
const WIDTHS: Readonly<
  Partial<Record<AutoMovieAffordanceKind, IAutoMovieMotionHumanDefault.Key>>
> = {
  button: "grip.width.button",
  trigger: "grip.width.button",
  pedal: "grip.width.button",
  knob: "grip.width.knob",
  crank: "grip.width.knob",
  wheel: "grip.width.knob",
  slider: "grip.width.slider",
  hinge: "grip.width.hinge",
};

/** The world's up and ahead: a frame's +Y and +Z. */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/**
 * Half a turn about a frame's own +Z, which opposes a contact goal's effector
 * to its site (`IAutoMovieMotionGoal.align`).
 */
const OPPOSED: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 1, w: 0 },
};

/** The frame that leaves a transform unchanged. */
const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * A grasp resolved for `on`: the arm's goal for the closure, the grip socket's
 * frame there (world), the prop's frame there (world), the open preshape and
 * the closed fingers a hold keeps.
 */
interface IGrasp {
  side: AutoMovieHumanSide;
  goal: IAutoMovieMotionHumanEffectorGoal;
  hand: IAutoMovieQuaternion | undefined;
  socket: IAutoMovieRigidTransform | undefined;
  prop: IAutoMovieRigidTransform | undefined;
  open: IAutoMovieMotionHumanPosture["joints"];
  fingers: IAutoMovieMotionPropHold["fingers"];
  /*
   * The grasped part's colliders in the world at the closure, which the
   * preshape keeps the digits clear of; none for a body site.
   */
  colliders?: readonly IAutoMovieCurlChainUntilContact.ICollider[];
  /* The defaults the grasp read (the approach's setback). */
  defaults?: readonly IAutoMovieMotionHumanDefault.IUse[];
  /* The skill readings the grasp made (the preshape's aperture margin). */
  variations?: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/*
 * The peak grip aperture's safety margin over the slope's share of the
 * grasped width, metres, a novice's wider: the elite end is the cited
 * regression's intercept as `HumanPrehension.APERTURE_INTERCEPT` carries it,
 * read on the `path` axis with a trial-to-trial scatter. Built when a grasp
 * reads it, never at module load, so the module's place in an import cycle
 * cannot read the intercept before its own module has run.
 */
function apertureMargin(): IAutoMovieMotionHumanVariation.IRange {
  return {
    key: "grip.aperture",
    novice: 0.035,
    elite: HumanPrehension.APERTURE_INTERCEPT,
    unit: "m",
    source: {
      type: "provisional",
      missing:
        "the peak grip aperture's safety margin by proficiency (wider in children and under uncertainty, Kuhtz-Buschbeck et al. 1998; Wing, Turton and Fraser 1986)",
    },
    axis: "path",
    scatter: [0.1, 0.05],
  };
}

/**
 * A grasp of a prop's affordance at the closing second: the wrist the grasp
 * takes there (`at`), carried into the site's frame as the grip socket's frame,
 * so the arm's goal rides the site rigidly; the freedom the affordance leaves,
 * or the author's, its slide moved with `along`; the preshape opened to the
 * peak aperture for the grasped width from the closed fingers.
 */
function affordance<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  prop: string,
  seconds: number,
): IGrasp {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(prop);
  if (
    !(reader.prop.affordances ?? []).some(
      (a: IAutoMovieAffordance): boolean => a.id === props.target.site,
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "affordance",
      value: props.target.site,
      feasible: {
        kind: "alternatives",
        values: (reader.prop.affordances ?? []).map(
          (a: IAutoMovieAffordance): string => a.id,
        ),
      },
      reason: `the prop ${prop} declares no affordance ${props.target.site}`,
      fix: "name an affordance the prop declares",
    });
  // The grasp the arm reaches best among those the affordance's shape (and
  // a later use) admits (`motionHumanGripChoice`), so the hand's attitude on
  // the site is one the wrist can hold, at the closure and at every fixed
  // place a later stage lays the prop on.
  const rides: IAutoMovieRigidTransform[] = placements(
    context,
    props,
    prop,
    seconds,
  );
  const chosen: motionHumanGripChoice.IChosen = motionHumanGripChoice(context, {
    prop,
    site: props.target.site,
    side: props.side,
    ...(props.grip === undefined ? {} : { grip: props.grip }),
    ...(props.use === undefined ? {} : { use: props.use }),
    seconds,
    ...(rides.length === 0 ? {} : { rides }),
  });
  const closure: IAutoMovieMotionHumanGrip.ICloseResult =
    AutoMovieMotionHumanHand.closed(context.body, {
      side: props.side,
      grip: chosen.grip,
      hand: chosen.wrist,
      colliders: chosen.colliders,
    });
  const inside: [string, number] | undefined = Object.entries(
    closure.gaps,
  ).find(([, gap]: [string, number | undefined]): boolean => (gap ?? 0) < 0) as
    | [string, number]
    | undefined;
  if (inside !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "affordance",
      value: props.target.site,
      feasible: null,
      reason: `the ${inside[0]} would close ${(-inside[1] * 1000).toFixed(1)} mm inside the part`,
      fix: "choose another grip kind or affordance",
    });
  // The preshape's safety margin at the performer's skill: a novice opens
  // wider. The closure and its refusal do not read it.
  const margin: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, {
      range: apertureMargin(),
    });
  const held: IHeldGrasp = {
    point: chosen.wrist.point,
    rotation: chosen.wrist.rotation,
    joints: closure.joints,
    aperture: chosen.aperture,
    freedom: chosen.freedom,
  };
  const rotation: IAutoMovieQuaternion = held.rotation;
  const rest: ReturnType<typeof HumanHand.offset> = HumanHand.offset(
    context.body,
    props.side,
    "grip",
  );
  // The grip socket's frame whose +Y and +Z are the socket's normal and
  // forward, the alignment the reach reads a hand surface's goal by.
  const socket: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.add(
      held.point,
      AutoMovieEngineQuaternion.rotateVector(rotation, rest.point),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        rotation,
        HumanHand.align(
          { normal: UP, forward: AHEAD },
          { normal: rest.normal, forward: rest.forward },
        ),
      ),
    ),
  };
  const site: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(context, {
    target: props.target,
    seconds,
  });
  let offset: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.relative(site, socket);
  let freedom: IAutoMovieMotionContactFreedom | undefined =
    props.freedom ?? held.freedom;
  if (props.along !== undefined && props.along !== "nearest") {
    const moved: IAlong = along(
      context,
      props,
      props.along,
      prop,
      offset,
      rotation,
      site,
      freedom,
    );
    offset = moved.offset;
    freedom = moved.freedom;
  }
  // The hand arrives along the grasp's approach, its last stretch straight
  // along it (the `place.setback` default), so the open digits come onto the
  // part from the side the grasp closes on and never sweep through it; the
  // approach is carried into the grip socket's frame the goal is laid in.
  const setback: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "place.setback" });
  return {
    side: props.side,
    goal: {
      effector: { type: "hand", side: props.side, surface: "grip" },
      target: { type: "offset", of: props.target, transform: offset },
      align: "frame",
      approach: AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(socket.rotation),
        chosen.approach,
      ),
      setback: setback.value,
      ...(freedom === undefined ? {} : { freedom }),
    },
    defaults: [setback.use],
    hand: rotation,
    socket: AutoMovieEngineRigidTransform.compose(site, offset),
    prop: AutoMovieMotionHumanFrame.at(context, {
      target: { type: "root", entity: prop },
      seconds,
    }),
    open: HumanPreshape.open(
      context.body,
      props.side,
      held.joints,
      held.aperture,
      margin.value,
    ).joints,
    fingers: held.joints,
    colliders: chosen.colliders,
    variations: [margin.use],
  };
}

/**
 * The grasp `affordance` lays on the site: the wrist, the hand's rotation, the
 * closed digits, the grasped width and the freedom it leaves.
 */
interface IHeldGrasp {
  point: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  joints: IAutoMovieMotionHumanPosture["joints"];
  aperture: number;
  freedom: IAutoMovieMotionContactFreedom | undefined;
}

/**
 * A grip offset and its freedom moved along a round affordance's length to a
 * share of it, the move held within the slide the bar leaves either way, so the
 * hand never passes the bar's usable ends.
 */
function along<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  share: number,
  prop: string,
  offset: IAutoMovieRigidTransform,
  hand: IAutoMovieQuaternion,
  site: IAutoMovieRigidTransform,
  freedom: IAutoMovieMotionContactFreedom | undefined,
): IAlong {
  const declared: IAutoMovieAffordance | undefined = context
    .prop(prop)
    .prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === props.target.site,
    );
  if (share < 0 || share > 1 || declared?.length === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "along",
      value: share,
      feasible:
        declared?.length === undefined
          ? null
          : { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason:
        declared?.length === undefined
          ? `the affordance ${props.target.site} declares no length to take a share of`
          : "a share along the bar lies from 0 to 1",
      fix:
        declared?.length === undefined
          ? "grip it without along, or grip an affordance that declares its length"
          : "give a share from 0 to 1",
    });
  // The bar's +X in the closed hand's frame, against the freedom's axis.
  const bar: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(hand),
    AutoMovieEngineQuaternion.rotateVector(site.rotation, { x: 1, y: 0, z: 0 }),
  );
  const wanted: number = (share - 0.5) * declared.length;
  if (freedom?.type !== "cylinder" || freedom.slide === undefined)
    return {
      offset: {
        ...offset,
        position: { ...offset.position, x: offset.position.x + wanted },
      },
      freedom,
    };
  const sign: number =
    AutoMovieEngineVector3.dot(bar, freedom.axis) >= 0 ? 1 : -1;
  const ahead: number = sign > 0 ? freedom.slide.ahead : freedom.slide.back;
  const back: number = sign > 0 ? freedom.slide.back : freedom.slide.ahead;
  const moved: number = Math.min(ahead, Math.max(-back, wanted));
  const slide: IAutoMovieMotionContactFreedom.ISlide =
    sign > 0
      ? { back: back + moved, ahead: ahead - moved }
      : { back: ahead - moved, ahead: back + moved };
  return {
    offset: {
      ...offset,
      position: { ...offset.position, x: offset.position.x + moved },
    },
    freedom: { ...freedom, slide },
  };
}

/** A grip offset and freedom moved along a bar. */
interface IAlong {
  offset: IAutoMovieRigidTransform;
  freedom: IAutoMovieMotionContactFreedom | undefined;
}

/**
 * A grasp of a body site (a partner's palm, one's own wrist): the palm laid on
 * the site against its outward normal, held fixed unless the author frees it,
 * the preshape the flat hand.
 */
function body<Instant extends string>(
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
): IGrasp {
  return {
    side: props.side,
    goal: {
      effector: { type: "hand", side: props.side, surface: "palm" },
      target: props.target,
      align: "contact",
      freedom: props.freedom ?? { type: "fixed" },
    },
    hand: undefined,
    socket: undefined,
    prop: undefined,
    open: HumanHand.shape(props.side, "flat"),
    fingers: undefined,
  };
}

/**
 * The world motions of the prop just gripped to each later stage that lays it
 * on a fixed world frame and moves it (`carriedBy`). The hand rides each
 * rigidly (`rigid`), so the grasp is chosen where the arm also holds the hand
 * at every one of them, as a lift's raised place. A stage that keeps the prop
 * where it was closed on (a load phase's hold) asks nothing of the grasp beyond
 * its closure.
 */
function placements<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  prop: string,
  seconds: number,
): IAutoMovieRigidTransform[] {
  const motions: IAutoMovieRigidTransform[] = [];
  for (const stage of props.stages ?? []) {
    if (props.phases.at(stage.at) < seconds) continue;
    const motion: IAutoMovieRigidTransform | undefined = carriedBy(
      context,
      stage,
      prop,
      seconds,
    );
    if (motion !== undefined && !rests(motion)) motions.push(motion);
  }
  return motions;
}

/**
 * Whether a later stage keeps the prop just gripped where the hand closed on
 * it: a held stage on a fixed world frame whose motion of the prop is none.
 */
function still<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  stage: IAutoMovieMotionHumanReach.IStage<Instant>,
  prop: string,
  seconds: number,
): boolean {
  const motion: IAutoMovieRigidTransform | undefined = carriedBy(
    context,
    stage,
    prop,
    seconds,
  );
  return motion !== undefined && rests(motion);
}

/**
 * The world motion a later held stage gives the prop just gripped, laying it on
 * a fixed world frame: the frame the stage lays its point on, behind the
 * opposition a contact takes, less that point at the closure. None for any
 * other stage.
 */
function carriedBy<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  stage: IAutoMovieMotionHumanReach.IStage<Instant>,
  prop: string,
  seconds: number,
): IAutoMovieRigidTransform | undefined {
  if (stage.type !== "goal") return undefined;
  const goal: IAutoMovieMotionHumanEffectorGoal = stage.goal;
  const effector: IAutoMovieMotionHumanEffectorGoal["effector"] = goal.effector;
  if (
    effector.type !== "held" ||
    effector.prop !== prop ||
    effector.axis !== undefined ||
    goal.target.type !== "world"
  )
    return undefined;
  const point: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    context,
    {
      target:
        effector.site === undefined
          ? { type: "root", entity: prop }
          : { type: "site", entity: prop, site: effector.site },
      seconds,
    },
  );
  const contact: boolean = (goal.align ?? "frame") === "contact";
  const laid: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.compose(
    AutoMovieEngineRigidTransform.compose(goal.target.transform, goal.offset ?? IDENTITY),
    contact ? OPPOSED : IDENTITY,
  );
  return AutoMovieEngineRigidTransform.compose(laid, AutoMovieEngineRigidTransform.relative(point, IDENTITY));
}

/** Whether a prop's world motion leaves it where it was. */
function rests(motion: IAutoMovieRigidTransform): boolean {
  return (
    AutoMovieEngineVector3.length(motion.position) <= STILL_PLACE &&
    AutoMovieEngineQuaternion.angle(motion.rotation, IDENTITY.rotation) <=
      STILL_TURN
  );
}
/**
 * A later stage's goal on the prop just gripped, as a goal of the gripping
 * hand: the prop's point laid on the stage's frame carries the grip socket
 * where the grip holds it on the prop, so the hand follows the prop rigidly.
 * The approach is carried into the socket's frame, so a setback or retreat runs
 * along the same line.
 */
function rigid(
  context: IAutoMovieMotionHumanActionContext,
  grasp: IGrasp,
  goal: IAutoMovieMotionHumanEffectorGoal,
  i: number,
  seconds: number,
): IAutoMovieMotionHumanEffectorGoal {
  const effector: IAutoMovieMotionHumanEffectorGoal["effector"] = goal.effector;
  if (
    effector.type !== "held" ||
    effector.axis !== undefined ||
    grasp.socket === undefined ||
    grasp.prop === undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `stages[${i}].goal.effector`,
      value: effector.type,
      reason:
        "a prop gripped in this act is moved by laying its point, not by a held line",
      fix: "lay the prop's point on the stage's frame, or grip the prop in an earlier action",
    });
  const point: IAutoMovieRigidTransform =
    effector.site === undefined
      ? grasp.prop
      : AutoMovieMotionHumanFrame.at(context, {
          target: { type: "site", entity: effector.prop, site: effector.site },
          seconds,
        });
  const contact: boolean =
    (goal.align ?? (goal.target.type === "site" ? "contact" : "frame")) ===
    "contact";
  // The socket in the point's frame, behind the opposition a contact takes.
  const carried: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.compose(
    contact ? OPPOSED : IDENTITY,
    AutoMovieEngineRigidTransform.relative(point, grasp.socket),
  );
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    carried.rotation,
  );
  return {
    ...goal,
    effector: { type: "hand", side: grasp.side, surface: "grip" },
    offset: AutoMovieEngineRigidTransform.compose(goal.offset ?? IDENTITY, carried),
    align: "frame",
    approach: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      goal.approach ?? { x: 0, y: -1, z: 0 },
    ),
  };
}

/**
 * The goal that sets a gripped prop down on its destination, as
 * `AutoMovieMotionHumanCustody.place` sets a held one down: the prop's `via`
 * site (its origin when absent) laid on the destination's frame, opposed to a
 * worn region's surface when no offset is given and free to spin on it, with
 * the `place.setback` default's straight last stretch and the same retreat.
 */
function laid(
  context: IAutoMovieMotionHumanActionContext,
  grasp: IGrasp,
  prop: string,
  place: IAutoMovieMotionHumanGrip.IPlace,
  seconds: number,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): IAutoMovieMotionHumanEffectorGoal {
  const setback: number = defaulted(context, "place.setback", uses);
  const flat: boolean =
    place.target.type === "wear" && place.target.offset === undefined;
  // The laid site's +Y, into the surface, in the closed hand's frame.
  const normal = (): IAutoMovieVector3 => {
    const point: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      {
        target:
          place.via === undefined
            ? { type: "root", entity: prop }
            : { type: "site", entity: prop, site: place.via },
        seconds,
      },
    );
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(grasp.hand!),
      AutoMovieEngineQuaternion.rotateVector(point.rotation, UP),
    );
  };
  return {
    effector: {
      type: "held",
      prop,
      ...(place.via === undefined ? {} : { site: place.via }),
    },
    target: HumanCustody.frame(place.target),
    align: flat ? "contact" : "frame",
    setback,
    retreat: setback,
    track: "frozen",
    ...(place.freedom !== undefined
      ? { freedom: place.freedom }
      : flat
        ? { freedom: { type: "slab", normal: normal() } }
        : {}),
  };
}

/**
 * The hand's preshape on the way to a grasp: a `reach`-stage modifier that
 * opens the digits toward the open shape from the arm's leaving, fully open at
 * the peak share of the transport, and gives them back to the closure by the
 * closing instant (Jeannerod 1984). Named by its hand (`grip.preshape.<side>`),
 * so two hands gripping in one act (a plough's two handles, a barbell) each
 * keep their own.
 *
 * On a part with colliders the digits never enter it before the closure, as a
 * grasp planner opens the hand, approaches to contact and only then closes it
 * (GraspIt! `83a6d4c`, `src/DBase/graspit_db_planner.cpp`, `testGraspDynamic`).
 * Planned once from the arm's solved path (`clearPreshape`): the open shape
 * opens further toward the flat hand until the digits clear the part along the
 * approach, and the closure from it onto the closed digits is held, at each
 * knot, to the most the hand's place there lets close clear of the part. A
 * sample interpolates that plan.
 */
function preshape(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  grasp: IGrasp,
  prop: string | undefined,
  from: number,
  to: number,
  peak: number,
): IAutoMovieMotionHumanModifier {
  const top: number = from + peak * Math.max(0, to - from);
  const open: IAutoMovieMotionHumanPosture["joints"] = grasp.open;
  const colliders:
    | readonly IAutoMovieCurlChainUntilContact.ICollider[]
    | undefined = grasp.colliders;
  if (colliders === undefined || colliders.length === 0 || to <= top)
    return {
      name: `grip.preshape.${side}`,
      stage: "reach",
      channels: [`${side}Hand`],
      influence: { from, to, rise: top - from, fall: to - top, peak: 1 },
      write: (
        write: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture => ({
        ...write.posture,
        joints: { ...write.posture.joints, ...open },
      }),
    };
  let plan: IClearPreshape | undefined;
  function prepared(
    before: IAutoMovieMotionHumanPrimitive.Reader,
  ): IClearPreshape {
    plan ??= clearPreshape(
      context,
      side,
      open,
      colliders!,
      prop,
      top,
      to,
      before,
    );
    return plan;
  }
  return {
    name: `grip.preshape.${side}`,
    stage: "reach",
    channels: [`${side}Hand`],
    // The plan writes the closure itself; at the closing instant it reaches
    // the closed digits the posture already shows.
    influence: { from, to, rise: top - from, fall: 0, peak: 1 },
    prepare: (props: IAutoMovieMotionHumanModifier.IPrepare): void => {
      plan = undefined;
      prepared(props.before);
    },
    write: (
      write: IAutoMovieMotionHumanModifier.IWrite,
    ): IAutoMovieMotionHumanPosture => {
      const cleared: IClearPreshape = prepared(write.before);
      return {
        ...write.posture,
        joints: { ...write.posture.joints, ...cleared.at(write.seconds) },
      };
    },
  };
}

/** A preshape planned clear of the part: the digits at a second. */
interface IClearPreshape {
  at(seconds: number): IAutoMovieMotionHumanPosture["joints"];
}

/**
 * Plan a preshape's opening and closure clear of the grasped part, on the arm's
 * solved path (`preshape`). The hand's place and the part's colliders are read
 * at `CLEAR_SPANS` even spans over the closure, from the peak aperture to the
 * closing instant. The open shape is the least blend from the aperture's toward
 * the flat hand whose digits clear the part at every one of those knots before
 * the closing instant. At each knot the closure's share is bisected to the most
 * that stays clear, the closing instant's held at 1; a middle knot is added
 * wherever the bound interpolated there misses the exact one by more than
 * `CLEAR_SHARE`, to `CLEAR_DEPTH` halvings (AutoKnots' error-bounded
 * refinement), and the bound is made to rise only, so no digit opens again. A
 * sample takes the closure's minimum-jerk share under that bound, interpolated
 * between the knots.
 */
function clearPreshape(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  open: IAutoMovieMotionHumanPosture["joints"],
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  prop: string | undefined,
  top: number,
  to: number,
  before: IAutoMovieMotionHumanPrimitive.Reader,
): IClearPreshape {
  const body: IAutoMovieMotionHumanBody = context.body;
  const wrist: AutoMovieHumanoidBone = `${side}Hand`;
  const reads: ReadonlySet<AutoMovieHumanoidBone> =
    new Set<AutoMovieHumanoidBone>([wrist]);
  const digits: readonly AutoMovieHumanoidBone[] =
    HumanGrip.CLOSING.power.flatMap(
      (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
        HumanGrip.bones(side, digit),
    );
  const shown: IAutoMovieMotionHumanPosture["joints"] = before(to).joints;
  const closed: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of digits)
    if (shown[bone] !== undefined) closed[bone] = shown[bone]!;
  const clearance: ReturnType<typeof HumanGrip.prepareClearance> =
    HumanGrip.prepareClearance(body, side);
  // The farthest a digit's surface reaches from the wrist: the hand's length,
  // and half its breadth for the phalanges' radii and the thumb's spread.
  const reach: number = body.measure.hand + body.measure.handBreadth / 2;
  const reader: IAutoMovieMotionHumanPropReader | undefined =
    prop === undefined ? undefined : context.prop(prop);
  const closing: IAutoMovieRigidTransform | undefined = reader?.frame(
    context.start + to,
  );
  // The hand where the arm shows it and the part where it is at a second.
  interface IKnot {
    seconds: number;
    hand: IAutoMovieMotionHumanHand.IWrist;
    part: readonly IAutoMovieCurlChainUntilContact.ICollider[];
  }
  function knot(seconds: number): IKnot {
    const placed: IAutoMovieResolvedBone = humanFrameScope
      .posed(body, before(seconds), reads)
      .get(wrist)!;
    const frame: IAutoMovieRigidTransform | undefined = reader?.frame(
      context.start + seconds,
    );
    const point: IAutoMovieVector3 = placed.worldPosition;
    const moved: readonly IAutoMovieCurlChainUntilContact.ICollider[] =
      frame === undefined || closing === undefined
        ? colliders
        : colliders.map(
            (
              c: IAutoMovieCurlChainUntilContact.ICollider,
            ): IAutoMovieCurlChainUntilContact.ICollider => ({
              ...c,
              frame: AutoMovieEngineRigidTransform.compose(
                frame,
                AutoMovieEngineRigidTransform.relative(closing, c.frame),
              ),
            }),
          );
    return {
      seconds,
      hand: { point, rotation: placed.worldRotation },
      // No digit reaches past the hand's length from the wrist: a collider
      // whose bounds lie farther cannot meet one.
      part: moved.filter(
        (c: IAutoMovieCurlChainUntilContact.ICollider): boolean => {
          const box: ReturnType<
            typeof AutoMovieEnginePhysics.physicalShapeBounds
          > = AutoMovieEnginePhysics.physicalShapeBounds(c.frame, c.shape);
          return (
            Math.hypot(
              Math.max(0, box.min.x - point.x, point.x - box.max.x),
              Math.max(0, box.min.y - point.y, point.y - box.max.y),
              Math.max(0, box.min.z - point.z, point.z - box.max.z),
            ) <= reach
          );
        },
      ),
    };
  }
  function clear(
    joints: IAutoMovieMotionHumanPosture["joints"],
    at: IKnot,
  ): boolean {
    const floor: number = -AutoMovieMotionHumanGripCandidates.CONTACT;
    return (
      at.part.length === 0 ||
      clearance(joints, at.hand, at.part, floor) >= floor
    );
  }
  // The share in [0, 1] where a test monotone in it turns, to
  // `CLEAR_HALVINGS`: the last share it admits.
  function turn(admits: (share: number) => boolean): number {
    if (admits(1)) return 1;
    if (!admits(0)) return 0;
    let low: number = 0;
    let high: number = 1;
    for (let i: number = 0; i < CLEAR_HALVINGS; ++i) {
      const middle: number = (low + high) / 2;
      if (admits(middle)) low = middle;
      else high = middle;
    }
    return low;
  }
  const times: number[] = Array.from(
    { length: CLEAR_SPANS + 1 },
    (_: unknown, i: number): number => top + ((to - top) * i) / CLEAR_SPANS,
  );
  const coarse: IKnot[] = times.map(knot);

  // Open the least toward flat that clears the part on every knot before the
  // closing instant: the more open the clearer, so the last share that does
  // not clear, bisected from the aperture's shape (0) to flat (1).
  const opening: ReturnType<typeof prepareHumanShapeBlend> =
    prepareHumanShapeBlend(open, HumanHand.shape(side, "flat"));
  const approaching: readonly IKnot[] = coarse.slice(0, -1);
  function clears(share: number): boolean {
    return approaching.every((at: IKnot): boolean => clear(opening(share), at));
  }
  const spread: number = clears(0)
    ? 0
    : clears(1)
      ? Math.min(
          1,
          turn((share: number): boolean => !clears(share)) +
            2 ** -CLEAR_HALVINGS,
        )
      : 1;
  const opened: IAutoMovieMotionHumanPosture["joints"] = opening(spread);
  const closure: ReturnType<typeof prepareHumanShapeBlend> =
    prepareHumanShapeBlend(opened, closed);
  function limit(at: IKnot): number {
    return at.seconds >= to
      ? 1
      : turn((share: number): boolean => clear(closure(share), at));
  }

  // The closure bound on the knots, a middle added wherever the bound
  // interpolated there misses the exact one by more than `CLEAR_SHARE`.
  const knots: [number, number][] = [[coarse[0]!.seconds, limit(coarse[0]!)]];
  function refine(
    a: [number, number],
    b: [number, number],
    depth: number,
  ): void {
    if (depth < CLEAR_DEPTH) {
      const seconds: number = (a[0] + b[0]) / 2;
      const middle: [number, number] = [seconds, limit(knot(seconds))];
      if (Math.abs(middle[1] - (a[1] + b[1]) / 2) > CLEAR_SHARE) {
        refine(a, middle, depth + 1);
        refine(middle, b, depth + 1);
        return;
      }
    }
    knots.push(b);
  }
  for (let i: number = 1; i < coarse.length; ++i)
    refine(
      knots[knots.length - 1]!,
      [coarse[i]!.seconds, limit(coarse[i]!)],
      0,
    );
  // The bound only rises, so no digit opens again on its way to the closure.
  const bound: number[] = knots.map((k: [number, number]): number => k[1]);
  for (let i: number = bound.length - 2; i >= 0; --i)
    bound[i] = Math.min(bound[i]!, bound[i + 1]!);
  const instants: number[] = knots.map((k: [number, number]): number => k[0]);
  return {
    at: (seconds: number): IAutoMovieMotionHumanPosture["joints"] => {
      if (seconds <= top) return opened;
      if (seconds >= to) return closed;
      let i: number = 0;
      while (i < instants.length - 2 && instants[i + 1]! <= seconds) ++i;
      const w: number =
        (seconds - instants[i]!) /
        Math.max(1e-12, instants[i + 1]! - instants[i]!);
      const most: number = bound[i]! + (bound[i + 1]! - bound[i]!) * w;
      return closure(
        Math.min(
          most,
          AutoMovieEngineMotionSampling.minimumJerkShare(
            (seconds - top) / (to - top),
          ),
        ),
      );
    },
  };
}

/** The halvings of a preshape's opening and closure shares. */
const CLEAR_HALVINGS: number = 10;

/** The spans a preshape's closure window is first read at, uniformly. */
const CLEAR_SPANS: number = 8;

/** The most halvings of a span where a preshape's closure bound bends. */
const CLEAR_DEPTH: number = 3;

/** The closure share a bound may miss between two knots before a middle one. */
const CLEAR_SHARE: number = 0.05;

/**
 * Parts combined into one: every list concatenated in order, the single fields
 * taken from the first part that has them.
 */
function merged(
  parts: readonly IAutoMovieMotionHumanAuthoring.IPart[],
): IAutoMovieMotionHumanAuthoring.IPart {
  function all<K extends keyof IAutoMovieMotionHumanAuthoring.IPart>(
    key: K,
  ): NonNullable<IAutoMovieMotionHumanAuthoring.IPart[K]> {
    return parts.flatMap(
      (part: IAutoMovieMotionHumanAuthoring.IPart) =>
        (part[key] ?? []) as readonly unknown[],
    ) as unknown as NonNullable<IAutoMovieMotionHumanAuthoring.IPart[K]>;
  }
  const flight: IAutoMovieMotionHumanAuthoring.IPart["flight"] = parts.find(
    (part: IAutoMovieMotionHumanAuthoring.IPart) => part.flight !== undefined,
  )?.flight;
  const ends: IAutoMovieMotionHumanAuthoring.IPart["ends"] = parts.find(
    (part: IAutoMovieMotionHumanAuthoring.IPart) => part.ends !== undefined,
  )?.ends;
  return AutoMovieMotionHumanAuthoring.part({
    primitives: all("primitives"),
    modifiers: all("modifiers"),
    events: all("events"),
    claims: all("claims"),
    defaults: all("defaults"),
    leans: all("leans"),
    attachments: all("attachments"),
    variations: all("variations"),
    contacts: all("contacts"),
    weapons: all("weapons"),
    cues: all("cues"),
    limits: all("limits"),
    forces: all("forces"),
    ...(flight === undefined ? {} : { flight }),
    ...(ends === undefined ? {} : { ends }),
  });
}

/**
 * Refuses an instant that does not come after the one before it (strictly where
 * the move between them takes time).
 */
function ordered(
  axis: string,
  before: number,
  after: number,
  strict: boolean,
): void {
  if (strict ? after > before : after >= before) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value: after,
    feasible: {
      kind: "range",
      minimum: before,
      maximum: null,
      unit: "s",
      ...(strict ? { open: "minimum" as const } : {}),
    },
    reason: `the ${axis} instant at ${after} s comes before ${before} s`,
    fix: "name the drive's instants in clock order",
  });
}

/**
 * A prop articulation a drive moves: the prop, the articulation's id, its
 * travel as the action enters, its declared affordance and, for a hinge, its
 * line in the world.
 */
interface IDriven {
  prop: string;
  articulation: string;
  base: number;
  declared: IAutoMovieAffordance | undefined;
  line: { point: IAutoMovieVector3; axis: IAutoMovieVector3 } | undefined;
}

/**
 * The articulation a drive's target rides, when it is a site of a prop that
 * articulates by the mechanism's kind (`operateDrive.part`); none otherwise.
 */
function articulation<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IDrive<Instant>,
): IDriven | undefined {
  const target: IAutoMovieMotionFrameTarget = props.target;
  if (target.type !== "site" || target.entity === undefined) return undefined;
  const reader: IAutoMovieMotionHumanPropReader | undefined = readProp(
    context,
    target.entity,
  );
  if (reader === undefined) return undefined;
  const part: IAutoMovieMotionHumanOperateDrive.IPart | undefined =
    operateDrive.part(
      context,
      { kind: "prop", subject: target.entity, point: target.site },
      0,
      MECHANISMS[props.mechanism.type],
    );
  if (part === undefined) return undefined;
  return {
    prop: part.prop,
    articulation: part.articulation,
    base: part.base,
    declared: reader.prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === part.articulation,
    ),
    line: part.line,
  };
}

/** The operate kind whose articulations each mechanism moves. */
const MECHANISMS: Readonly<
  Record<
    IAutoMovieMotionHumanGrip.IMechanism["type"],
    Parameters<typeof operateDrive.part>[3]
  >
> = {
  press: "button",
  turn: "knob",
  slide: "slider",
  swing: "hinge",
};

/**
 * A mechanism's signed amount in its unit: a press's or a slide's metres, a
 * turn's or a swing's degrees; a press with no travel takes the articulation's
 * own.
 */
function mechanismAmount(
  mechanism: IAutoMovieMotionHumanGrip.IMechanism,
  driven: IDriven | undefined,
): number {
  switch (mechanism.type) {
    case "press": {
      const travel: number | undefined =
        mechanism.travel ?? driven?.declared?.travel;
      if (travel === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "mechanism.travel",
          value: null,
          reason:
            "the press names no travel and its target's articulation states none",
          fix: "give the press's travel in metres",
        });
      return travel;
    }
    case "slide":
      return mechanism.travel;
    case "turn":
    case "swing":
      return mechanism.angle;
  }
}

/**
 * Refuses a move that takes an articulation past its declared range: from minus
 * its `reverse` (minus its `travel` for a wheel, which turns either side) to
 * its `travel`. An articulation with no travel (a crank) turns without limit.
 */
function ranged(driven: IDriven, amount: number): void {
  const declared: IAutoMovieAffordance | undefined = driven.declared;
  if (declared?.travel === undefined) return;
  const lowest: number =
    declared.kind === "wheel" ? -declared.travel : -(declared.reverse ?? 0);
  const reached: number = driven.base + amount;
  if (reached >= lowest - 1e-9 && reached <= declared.travel + 1e-9) return;
  const angular: boolean =
    declared.kind === "hinge" ||
    declared.kind === "knob" ||
    declared.kind === "wheel" ||
    declared.kind === "crank";
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "mechanism",
    value: amount,
    feasible: {
      kind: "range",
      minimum: lowest - driven.base,
      maximum: declared.travel - driven.base,
      unit: angular ? "deg" : "m",
    },
    reason: `the move would take ${driven.articulation} to ${reached}, past its range from ${lowest} to ${declared.travel}`,
    fix: "move the mechanism less, within its feasible range",
  });
}

/**
 * The move's travel at a second since the action's start, in the mechanism's
 * unit from its rest at `at`: the profile's value less its value at `at`, or
 * the amount on a minimum-jerk move from `at` to `until`.
 */
function traveled(
  context: IAutoMovieMotionHumanActionContext,
  profile: IAutoMovieMotionProfile | undefined,
  amount: number,
  at: number,
  until: number,
): (seconds: number) => number {
  if (profile !== undefined) {
    const plan: IAutoMovieMotionProfile.IPlan =
      AutoMovieEngineMotionProfile.prepare(profile);
    const rest: number = plan.at(context.start + at).value;
    return (seconds: number): number =>
      plan.at(context.start + seconds).value - rest;
  }
  return (seconds: number): number => {
    if (seconds <= at) return 0;
    if (seconds >= until) return amount;
    return (
      amount *
      AutoMovieEngineMotionSampling.minimumJerkShare(
        (seconds - at) / (until - at),
      )
    );
  };
}

/** A rigid motion of the world: a turn about a pivot, then a shift. */
interface IMotion {
  rotation: IAutoMovieQuaternion;
  pivot: IAutoMovieVector3;
  shift: IAutoMovieVector3;
}

/**
 * The rigid motion from a straight drive's closure to its driven contact. Bind
 * the rest frame once. Read the current prop on its parent and pose the
 * articulation at the commanded travel, as Godot's slider composes its saved
 * joint frame with the current body transform. The hand rides that same frame.
 * The contact's frame on the prop is prepared once over the travel (`knotted`)
 * unless another articulation of live state also moves it (`ridden`).
 */
function straight<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IDrive<Instant>,
  driven: IDriven | undefined,
  amount: number,
  at: number,
): ((value: number, seconds: number) => IMotion) | undefined {
  const type: IAutoMovieMotionHumanGrip.IMechanism["type"] =
    props.mechanism.type;
  if (
    driven === undefined ||
    amount === 0 ||
    (type !== "press" && type !== "slide") ||
    props.target.type !== "site"
  )
    return undefined;
  const stroke: operateDrive.IPart | undefined = operateDrive.part(
    context,
    { kind: "prop", subject: driven.prop, point: props.target.site },
    amount,
    MECHANISMS[type],
  );
  if (stroke === undefined) return undefined;
  // Where no other articulation can move the contact, its frame on the prop
  // is a function of the travel alone: prepare it once on knots and compose
  // it with the prop's live frame at each second. Otherwise the contact rides
  // a live articulation state, which each second reads.
  const reader: IAutoMovieMotionHumanPropReader = context.prop(driven.prop);
  const origin: IAutoMovieRigidTransform = reader.frame(context.start);
  const local: ((progress: number) => IAutoMovieRigidTransform) | undefined =
    ridden(reader, props.target.site, stroke.articulation)
      ? undefined
      : knotted(
          (progress: number): IAutoMovieRigidTransform =>
            AutoMovieEngineRigidTransform.relative(origin, stroke.frame(progress)),
        );
  function frame(progress: number, film: number): IAutoMovieRigidTransform {
    return local === undefined || progress < 0 || progress > 1
      ? stroke!.frame(progress, film)
      : AutoMovieEngineRigidTransform.compose(reader.frame(film), local(progress));
  }
  const rest: IAutoMovieRigidTransform = frame(0, context.start + at);
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    rest.rotation,
  );
  const still: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  return (value: number, seconds: number): IMotion => {
    const live: IAutoMovieRigidTransform = frame(
      value / amount,
      context.start + Math.max(at, seconds),
    );
    const turning: boolean =
      live.rotation.x !== rest.rotation.x ||
      live.rotation.y !== rest.rotation.y ||
      live.rotation.z !== rest.rotation.z ||
      live.rotation.w !== rest.rotation.w;
    return {
      rotation: turning
        ? AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(live.rotation, inverse),
          )
        : still,
      pivot: turning ? rest.position : zero,
      shift: AutoMovieEngineVector3.subtract(live.position, rest.position),
    };
  };
}

/**
 * Whether a contact rides an articulation other than the driven one that the
 * prop's live state can move: a leader up the chain the contact rides other
 * than the driven degree's own, as `operateDrive.part` reads those each second.
 * A prop whose context tracks no state has none.
 */
function ridden(
  reader: IAutoMovieMotionHumanPropReader,
  site: string,
  articulation: string,
): boolean {
  if (reader.state === undefined) return false;
  const byId: ReadonlyMap<string, IAutoMovieAffordance> = new Map(
    (reader.prop.affordances ?? []).map(
      (a: IAutoMovieAffordance): [string, IAutoMovieAffordance] => [a.id, a],
    ),
  );
  const degree: string =
    AutoMovieEngineAffordanceArticulation.leader(byId, articulation) ??
    articulation;
  const seen: Set<string> = new Set();
  let link: IAutoMovieAffordance | undefined = byId.get(site);
  while (link !== undefined && !seen.has(link.id)) {
    seen.add(link.id);
    const leader: string | null = AutoMovieEngineAffordanceArticulation.leader(
      byId,
      link.id,
    );
    if (leader !== null && leader !== degree) return true;
    link = link.rides === undefined ? undefined : byId.get(link.rides);
  }
  return false;
}

/**
 * A rigid frame along a progress from 0 to 1, prepared on knots and read by
 * interpolation. The ends are always knots; an interval is halved only where
 * the frame interpolated at its middle misses the exact one by more than
 * `KNOT_PLACE` or `KNOT_TURN`, the error-bounded refinement of AutoKnots
 * (Vitenti et al. 2024), to at most `KNOT_DEPTH` halvings. A read lerps the
 * position and slerps the rotation between the knots around its progress, as
 * Godot reads a baked transform track (`scene/animation/animation_mixer.cpp`,
 * 7c97c29). A straight drive's contact needs two knots.
 */
function knotted(
  exact: (progress: number) => IAutoMovieRigidTransform,
): (progress: number) => IAutoMovieRigidTransform {
  const shares: number[] = [];
  const frames: IAutoMovieRigidTransform[] = [];
  function between(
    a: IAutoMovieRigidTransform,
    b: IAutoMovieRigidTransform,
    w: number,
  ): IAutoMovieRigidTransform {
    return {
      position: AutoMovieEngineVector3.lerp(a.position, b.position, w),
      rotation: AutoMovieEngineQuaternion.slerp(a.rotation, b.rotation, w),
    };
  }
  function refine(
    from: number,
    start: IAutoMovieRigidTransform,
    to: number,
    end: IAutoMovieRigidTransform,
    depth: number,
  ): void {
    const middle: number = (from + to) / 2;
    const truth: IAutoMovieRigidTransform = exact(middle);
    const guess: IAutoMovieRigidTransform = between(start, end, 0.5);
    if (
      depth < KNOT_DEPTH &&
      (AutoMovieEngineVector3.distance(guess.position, truth.position) >
        KNOT_PLACE ||
        AutoMovieEngineQuaternion.angle(guess.rotation, truth.rotation) >
          KNOT_TURN)
    ) {
      refine(from, start, middle, truth, depth + 1);
      refine(middle, truth, to, end, depth + 1);
      return;
    }
    shares.push(from);
    frames.push(start);
  }
  const last: IAutoMovieRigidTransform = exact(1);
  refine(0, exact(0), 1, last, 0);
  shares.push(1);
  frames.push(last);
  return (progress: number): IAutoMovieRigidTransform => {
    let low: number = 0;
    let high: number = shares.length - 1;
    while (high - low > 1) {
      const middle: number = (low + high) >> 1;
      if (shares[middle]! <= progress) low = middle;
      else high = middle;
    }
    return between(
      frames[low]!,
      frames[high]!,
      (progress - shares[low]!) / (shares[high]! - shares[low]!),
    );
  };
}

/** The largest move of a held prop that leaves it still, metres. */
const STILL_PLACE: number = 1e-9;

/** The largest turn of a held prop that leaves it still, degrees. */
const STILL_TURN: number = 1e-7;

/** The most a prepared contact frame strays in place between knots, metres. */
const KNOT_PLACE: number = 1e-6;

/** The most a prepared contact frame strays in turn between knots, degrees. */
const KNOT_TURN: number = 1e-4;

/** The most halvings of a prepared frame's progress: 1024 intervals. */
const KNOT_DEPTH: number = 10;

/**
 * The mechanism's rigid motion at a travel, in the world: a press pushes in
 * against the target's +Y, a slide moves along its +X (both along the driven
 * articulation's own line, `along`, when one is given), a turn turns about its
 * +Y through its origin, and a swing turns about the hinge line.
 */
function moved(
  context: IAutoMovieMotionHumanActionContext,
  mechanism: IAutoMovieMotionHumanGrip.IMechanism,
  site: IAutoMovieRigidTransform,
  driven: IDriven | undefined,
  at: number,
  along: ((value: number, seconds: number) => IMotion) | undefined,
): (value: number, seconds: number) => IMotion {
  if (along !== undefined) return along;
  const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  function axis(local: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(site.rotation, local);
  }
  switch (mechanism.type) {
    case "press": {
      const down: IAutoMovieVector3 = axis({ x: 0, y: -1, z: 0 });
      return (value: number): IMotion => ({
        rotation: still,
        pivot: zero,
        shift: AutoMovieEngineVector3.scale(down, value),
      });
    }
    case "slide": {
      const direction: IAutoMovieVector3 = axis({ x: 1, y: 0, z: 0 });
      return (value: number): IMotion => ({
        rotation: still,
        pivot: zero,
        shift: AutoMovieEngineVector3.scale(direction, value),
      });
    }
    case "turn": {
      const up: IAutoMovieVector3 = axis(UP);
      return (value: number): IMotion => ({
        rotation: AutoMovieEngineQuaternion.fromAxisAngle(up, value),
        pivot: site.position,
        shift: zero,
      });
    }
    case "swing": {
      const line: { point: IAutoMovieVector3; axis: IAutoMovieVector3 } =
        mechanism.hinge === undefined
          ? hingeOf(driven)
          : ((): { point: IAutoMovieVector3; axis: IAutoMovieVector3 } => {
              const hinge: IAutoMovieRigidTransform =
                AutoMovieMotionHumanFrame.at(context, {
                  target: mechanism.hinge,
                  seconds: at,
                });
              return {
                point: hinge.position,
                axis: AutoMovieEngineQuaternion.rotateVector(
                  hinge.rotation,
                  UP,
                ),
              };
            })();
      const unit: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        line.axis,
      );
      return (value: number): IMotion => ({
        rotation: AutoMovieEngineQuaternion.fromAxisAngle(unit, value),
        pivot: line.point,
        shift: zero,
      });
    }
  }
}

/**
 * The hinge line a swing turns about when it names none: the line of the prop's
 * hinge articulation its target rides, refused where it rides none.
 */
function hingeOf(driven: IDriven | undefined): {
  point: IAutoMovieVector3;
  axis: IAutoMovieVector3;
} {
  if (driven?.line !== undefined) return driven.line;
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "mechanism.hinge",
    value: null,
    reason:
      "the swing names no hinge and its target rides no hinge articulation of a prop",
    fix: "give the hinge's frame, its +Y the hinge line",
  });
}

/**
 * A limb goal carried by a rigid motion: its wrist and elbow hint moved, its
 * rotation turned; its contact and freedom, in the hand's frame, unchanged.
 */
function carry(
  motion: IMotion,
  goal: IAutoMovieHumanLimbGoal,
): IAutoMovieHumanLimbGoal {
  function map(point: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        motion.pivot,
        AutoMovieEngineQuaternion.rotateVector(
          motion.rotation,
          AutoMovieEngineVector3.subtract(point, motion.pivot),
        ),
      ),
      motion.shift,
    );
  }
  return {
    ...goal,
    point: map(goal.point),
    bend: map(goal.bend),
    ...(goal.rotation === undefined
      ? {}
      : {
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(motion.rotation, goal.rotation),
          ),
        }),
  };
}

/** The other hand. */
function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
  return side === "left" ? "right" : "left";
}

/** A prop of the performance, or none where the subject names no prop. */
function readProp(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): IAutoMovieMotionHumanPropReader | undefined {
  try {
    return context.prop(subject);
  } catch {
    return undefined;
  }
}

/** A numeric default's value for this occurrence, its use recorded. */
function defaulted(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): number {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key });
  uses.push(valued.use);
  return typeof valued.value === "number" ? valued.value : 0;
}

/** The prop a gripped site lies on, refused for a site that names none. */
function propOf(target: IAutoMovieMotionFrameTargetSite): string {
  if (target.entity !== undefined) return target.entity;
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "affordance",
    value: target.site,
    feasible: null,
    reason: "the site names no prop, so no affordance can be read",
    fix: "give the prop's subject as target.entity",
  });
}
