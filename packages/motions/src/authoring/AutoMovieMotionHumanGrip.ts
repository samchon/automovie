import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionKeyCurve,
  AutoMovieEngineMotionSampling,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieAffordanceKind,
  AutoMovieGripKind,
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
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanOperateDrive,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionSlot,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { operate as operateLaw } from "../affordance/internal/operate";
import { operateDrive } from "../affordance/internal/operateDrive";
import { HUMAN_CHANNEL_ORDER } from "../internal/action-channels/HUMAN_CHANNEL_ORDER";
import { HUMAN_GRIP_CANDIDATES_CONTACT } from "../internal/grasp/HUMAN_GRIP_CANDIDATES_CONTACT";
import { HUMAN_GRIP_CLOSING } from "../internal/grasp/HUMAN_GRIP_CLOSING";
import type { IHumanGripOnHeld } from "../internal/grasp/IHumanGripOnHeld";
import { humanCustodyFrame } from "../internal/prop-custody/humanCustodyFrame";
import { prepareCloseHumanGrip } from "../compose/internal/prepareCloseHumanGrip";
import { prepareHumanCustodyPlaced } from "../internal/prop-custody/prepareHumanCustodyPlaced";
import { prepareHumanGripBones } from "../internal/pickup/prepareHumanGripBones";
import { prepareHumanGripClearance } from "../internal/body-kinematics/prepareHumanGripClearance";
import { prepareHumanGripOnAt } from "../internal/grasp/prepareHumanGripOnAt";
import { joinHumanParts } from "../internal/part-composition/joinHumanParts";
import { planHumanAction } from "../internal/action-preparation/planHumanAction";
import { prepareHumanCurve } from "../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanJointTrack } from "../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { prepareHumanPlan } from "../internal/action-preparation/prepareHumanPlan";
import {
  prepareHumanStopScalarCurve,
} from "../internal/prepared-tracks/prepareHumanStopScalarCurve";
import { prepareOpenHandPreshape } from "../internal/grasp/prepareOpenHandPreshape";
import { PREHENSION_APERTURE_INTERCEPT } from "../internal/prehension/PREHENSION_APERTURE_INTERCEPT";
import { readPrehensionAperture } from "../internal/prehension/readPrehensionAperture";
import type { IHumanGripChoiceChosen } from "../internal/grasp/IHumanGripChoiceChosen";
import type { IHumanGripChoiceProps } from "../internal/grasp/IHumanGripChoiceProps";
import { motionHumanGripChoice } from "../internal/grasp/motionHumanGripChoice";
import { prepareSelectiveSetDownGripMeasure } from "../internal/grasp/prepareSelectiveSetDownGripMeasure";
import { prepareSelectiveSetDownPinch } from "../internal/grasp/prepareSelectiveSetDownPinch";
import { preparePickUp as preparePickupMotion } from "../internal/pickup/preparePickUp";
import { preparePickUpDigitTrajectory } from "../internal/pickup/preparePickUpDigitTrajectory";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { humanOutgoingTrackSecond } from "../internal/prepared-track-sampling/humanOutgoingTrackSecond";
import { prepareReadPreparedRotation } from "../internal/prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../internal/prepared-track-sampling/prepareReadPreparedVector";
import { HumanHand } from "../posture/internal/HumanHand";
import { HumanHandShape } from "../internal/hand-kinematics/presets/HumanHandShape";
import {
  prepareAlignHumanHandSurface,
} from "../internal/hand-kinematics/prepareAlignHumanHandSurface";
import { prepareAssembleHumanPosture } from "../internal/body-kinematics/prepareAssembleHumanPosture";
import { prepareHumanHandAlignment } from "../internal/hand-kinematics/prepareHumanHandAlignment";
import { prepareHumanShapeBlend } from "../internal/pose-shape-blend/prepareHumanShapeBlend";
import { AutoMovieMotionHumanAuthoring } from "./AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHand } from "./AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSlot } from "./AutoMovieMotionHumanSlot";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { alongGrip } from "../internal/grasp/alongGrip";
import { atGripPoint } from "../internal/grasp/atGripPoint";
import { gripSlide } from "../internal/grasp/gripSlide";
import { prepareHumanBeneath } from "../internal/reference-frames/prepareHumanBeneath";
import { prepareHumanGripBodyGoal } from "./internal/prepareHumanGripBodyGoal";
import { prepareHumanGripFixedHingeDriveProfile } from "../internal/prepared-tracks/prepareHumanGripFixedHingeDriveProfile";
import { readGripArrival } from "../internal/prop-custody/readGripArrival";
import { refuseMovingGrip } from "../internal/grasp/refuseMovingGrip";
import { setGripArrival } from "../internal/prepared-track-sampling/setGripArrival";

const prepareHandBackTurn: (degrees: number) => IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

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
  /** The site and hold of an open hand's dorsal contact. */
  export interface IHandBack<Instant extends string> {
    /** The phases that resolve the hold and return instants. */
    phases: IAutoMovieMotionHumanPhases<Instant>;

    /** The hand that touches the body. */
    side: AutoMovieHumanSide;

    /** The performer's body site the hand rests on. */
    site: AutoMovieHumanoidRegion;

    /** When the hand arrives on the site. */
    contact: Instant;

    /** When the hand leaves the site. */
    release: Instant;

    /** When the arm and hand have returned to the underlying posture. */
    back: Instant;

    /** The angle about the site's +Y, in degrees. */
    turn: number;

    /** The elbow direction used while reaching the site. */
    elbow?: IAutoMovieMotionHumanReach.IArm<Instant>["elbow"];
  }

  /**
   * Rest the back of an open hand on the performer's own body.
   *
   * The arm fits the dorsal surface to the moving site at the authored angle,
   * claims the site as a grip, and returns after release. The public contact
   * uses film shares, and `grip` and `release` events use action seconds.
   *
   * @param context The performer and their underlying motion.
   * @param props The contacted site, hand, turn and named instants.
   * @returns The fitted arm, grip claim, events and dorsal contact window.
   * @throws {AutoMovieMotionHumanRefusal} As the reach or site claim refuses.
   */
  export function handBack<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IHandBack<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { phases, side, site, contact, release, back }: IHandBack<Instant> =
      props;
    const reached: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side,
        back,
        ...(props.elbow === undefined ? {} : { elbow: props.elbow }),
        shape: "flat",
        stages: [
          {
            type: "goal",
            start: contact,
            end: release,
            touch: true,
            goal: {
              effector: { type: "hand", side, surface: "handBack" },
              target: { type: "site", site },
              align: "contact",
              offset: {
                position: { x: 0, y: 0, z: 0 },
                rotation: prepareHandBackTurn(props.turn),
              },
            },
          },
        ],
      });
    const slot: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanSlot.claim(context, {
        phases,
        entity: context.subject,
        site,
        role: "grip",
        side,
        start: contact,
        end: release,
      });
    const start: number = phases.time(contact);
    const end: number = phases.time(release);
    return {
      ...reached,
      claims: [...reached.claims, ...slot.claims],
      events: [
        ...reached.events,
        { name: "grip", time: start },
        { name: "release", time: end },
      ],
      contacts: [
        ...reached.contacts,
        {
          part: `${side}Hand`,
          kind: "grip",
          start: start / phases.end,
          end: end / phases.end,
          region: side === "left" ? "handBackLeft" : "handBackRight",
          support: {
            kind: "person",
            subject: context.subject,
            type: "region",
            region: site,
          },
        },
      ],
    };
  }

  /**
   * Prepare the reach, closure and optional upright lift of one prop.
   *
   * A grip added by the second hand steadies the prop. A rigid capsule whose
   * fingers miss the first grasp uses the calibrated wrist and digit trajectory.
   *
   * @param context The occurrence, including the prop, site, side and lift.
   * @returns The phases and prepared parts of the pickup.
   * @throws {AutoMovieMotionHumanRefusal} When the grip cannot be reached or
   *   closed, or the lift is negative or asked of the steadying hand.
   */
  export function preparePickUp(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  ): IAutoMovieMotionHumanAuthoring.IPrepare {
    return preparePickupMotion(context, width, planGrip);
  }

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
    const socket = HumanHand.prepareOffset(body, side, "grip")();
    const align = prepareHumanHandAlignment(socket);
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
   *   hand holding two props at once.
   * - `release`, the instant the hand opens (held past the action when absent);
   *   `back`, the instant the arm is back at its entry angles after the release
   *   (it stays where it let go when absent).
   * - `digits`: `close`, a nonempty list of distinct digits participating in
   *   the chosen grip kind. Other digits keep their underlying tracks.
   *   `open`, `clear` for a preshape planned clear of the part
   *   along the approach, or `closure` for the closure opening the hand from
   *   the arm's leaving, fitted to the reach (`clear` when absent).
   * - `arrive`: `moving` meets a movable prop at its displayed translation
   *   velocity and carries it to rest at the next goal. Without a next goal,
   *   braking uses the hold, release or action end and travels half the site's
   *   speed times that span. The prop may ride a moving support before closure.
   *   `still` comes to rest at the contact and is the default.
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
   * Result: the arm's reach from `from` to `back` (or the action's end), the
   * digits' closure, and the preshape's digit tracks, each hand's its own, so
   * both hands may grip in one act; the events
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
   * Variation: through the reach's aimed approach,
   * and on a prop's site the preshape's peak aperture, whose safety margin over
   * the grasped width is a novice's wider (`grip.aperture`, read through
   * `AutoMovieMotionHumanVariation.quantity` and reported in the part's
   * `variations`). The closure itself, and any refusal, is a function of the
   * site and the body.
   *
   * @param context The occurrence's context.
   * @param props The site, the hand, the instants, the stages and the options.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `affordance` as `prepareAt`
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
   *   `parameter` on `along` for a missing bar length or a share outside
   *   [0, 1], on `digits.close` for a duplicate or incompatible digit, and
   *   on `arrive` for a fixture, an independently driven prop, or a site or
   *   stage that cannot supply a moving key;
   *   `reach` when no palm roll seats on the body site or the site velocity
   *   cannot join the fitted keys. Includes refusals of
   *   `AutoMovieMotionHumanReach.arm` and `AutoMovieMotionHumanHand.close`.
   * With `digits.close`, only the named digits get new tracks and hold
   * angles. Keeping two props in one hand across actions still requires
   * performance custody to represent both attachments.
   */
  export function on<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return planGrip(context, props, false);
  }

  /* Static pickup owns a verified material receipt before taking custody. */
  function planGrip<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IOn<Instant>,
    verifyAcquisition: boolean,
  ): IAutoMovieMotionHumanPreparedPart {
    const duration: number = props.phases.end;
    const start: number =
      props.start === undefined ? 0 : props.phases.time(props.start);
    const closed: number = props.phases.time(props.time);
    const release: number | undefined =
      props.release === undefined
        ? undefined
        : props.phases.time(props.release);
    const reader: IAutoMovieMotionHumanPropReader | undefined =
      props.target.entity === undefined
        ? undefined
        : readProp(context, props.target.entity);
    const prop: string | undefined =
      reader === undefined ? undefined : props.target.entity;
    if (
      props.arrive === "moving" &&
      (reader?.prop.fixed === true || reader?.prop.motion !== undefined)
    )
      refuseMovingGrip(
        closed,
        "the hand cannot brake a fixture or a prop on its own motion",
      );
    if (props.along !== undefined && reader === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "along",
        value: props.along,
        reason: "an along grip needs a prop affordance with a length",
        fix: "omit along for a body site",
      });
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
      (props.take ??
        (props.side === "left"
          ? context.entry.holds.right
          : context.entry.holds.left) !== prop);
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
    function moves(stage: IAutoMovieMotionHumanReach.IStage<Instant>): boolean {
      const effector: IAutoMovieMotionHumanEffector | undefined =
        stage.type === "goal" ? stage.goal.effector : stage.effector;
      return effector?.type === "held" && effector.prop === prop;
    }
    const peak: IAutoMovieMotionHumanDefault.INumbered = defaulted(
      context,
      "grip.preshapePeak",
    );
    let grasp: IGrasp =
      prop === undefined
        ? body(context, props, closed)
        : prepareAffordance(context, props, reader!, start, take)(closed);
    const bones: readonly AutoMovieHumanoidBone[] | undefined =
      gripDigitBones(props.side, grasp.kind, props.digits?.close);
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
          props.phases.time(stage.start) < closed,
      );
    let after: readonly IAutoMovieMotionHumanReach.IStage<Instant>[] =
      given.filter(
        (stage: IAutoMovieMotionHumanReach.IStage<Instant>): boolean =>
          props.phases.time(stage.start) >= closed,
      );
    // A held stage that keeps the prop where the hand closed on it (a load
    // phase) is the grasp held: the arm stays on the grasp's own goal until
    // that stage's instant, on the body that reached it, instead of reaching
    // for the same place again.
    let hold: Instant | undefined;
    while (
      prop !== undefined &&
      after.length !== 0 &&
      prepareStill(context, after[0]!, prop)(closed)
    ) {
      hold = after[0]!.start;
      after = after.slice(1);
    }
    const laid: ILaid | undefined =
      props.place === undefined
        ? undefined
        : prepareLaid(context, grasp, prop!, props.place)(closed);
    const later: readonly IAutoMovieMotionHumanReach.IStage<Instant>[] =
      laid === undefined
        ? after
        : [...after, { type: "goal", goal: laid.goal, start: props.release! }];
    const attached: boolean =
      prop !== undefined &&
      (take || props.place !== undefined || after.some(moves));
    const velocity: IAutoMovieVector3 | undefined =
      props.arrive !== "moving"
        ? undefined
        : attached
          ? readGripArrival(context, grasp.goal.target, closed)
          : refuseMovingGrip(
              closed,
              "a moving grip must carry the prop as it brakes",
            );
    const brakeAt: Instant | undefined =
      velocity === undefined
        ? undefined
        : (hold ?? later[0]?.start ?? props.release ?? ("end" as Instant));
    const braked: number | undefined =
      brakeAt === undefined ? undefined : props.phases.time(brakeAt);
    const brake: IAutoMovieMotionHumanReach.IStage<Instant>[] =
      velocity === undefined || (hold === undefined && later.length !== 0)
        ? []
        : [
            {
              type: "goal",
              start: brakeAt!,
              touch: true,
              goal: {
                ...grasp.goal,
                setback: 0,
                track: "frozen",
                target: {
                  type: "world",
                  transform: {
                    ...grasp.socket!,
                    position: AutoMovieEngineVector3.addScaled(
                      grasp.socket!.position,
                      velocity,
                      (braked! - closed) / 2,
                    ),
                  },
                },
              },
            },
          ];
    if (
      braked !== undefined &&
      (!(braked > closed) || (brake.length === 0 && later[0]?.type !== "goal"))
    )
      refuseMovingGrip(braked, "the first stage after closure must finish at a later goal");
    const until: Instant | undefined =
      later.length === 0 ? (props.release ?? hold) : hold;
    const stages: IAutoMovieMotionHumanReach.IStage<Instant>[] = [
      ...before,
      {
        type: "goal",
        goal:
          velocity === undefined
            ? grasp.goal
            : {
                ...grasp.goal,
                target: { type: "world", transform: grasp.socket! },
                setback: 0,
                track: "frozen",
              },
        touch: true,
        start: props.time,
        ...(until === undefined || velocity !== undefined ? {} : { end: until }),
      },
      ...brake,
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
                goal: prepareRigid(
                  context,
                  grasp,
                  stage.goal,
                  before.length + brake.length + 1 + i,
                )(closed),
              }
            : stage,
      ),
    ];
    if (velocity !== undefined && brake.length === 0) {
      const index: number = before.length + 1;
      const next: IAutoMovieMotionHumanReach.IStage<Instant> = stages[index]!;
      if (next.type === "goal")
        stages[index] = { ...next, touch: true, goal: { ...next.goal, setback: 0 } };
    }
    const arm = (
      stages: readonly IAutoMovieMotionHumanReach.IStage<Instant>[],
      under: IAutoMovieMotionHumanActionContext = context,
    ): ReturnType<typeof AutoMovieMotionHumanReach.prepareArm> =>
      AutoMovieMotionHumanReach.prepareArm(under, {
        phases: props.phases,
        side: props.side,
        stages,
        ...(props.start === undefined ? {} : { start: props.start }),
        ...(props.back === undefined ? {} : { back: props.back }),
        ...(props.elbow === undefined ? {} : { elbow: props.elbow }),
        ...(props.recourse === undefined ? {} : { recourse: props.recourse }),
        ...(props.beneath === undefined ? {} : { beneath: props.beneath }),
      });
    const approach = arm(stages);
    const joined = ({
      base,
      part,
    }: typeof approach): IAutoMovieMotionHumanPreparedPart =>
      joinHumanParts([...base, part]);
    let fitted = joined(approach);
    if (
      verifyAcquisition &&
      attached &&
      velocity === undefined &&
      grasp.goal.freedom?.type === "fixed" &&
      grasp.colliders?.length
    ) {
      const candidate = prepareAcquisition(context, props, grasp, closed);
      const reached = candidate(fitted);
      const bind = (chosen: IGrasp): IAutoMovieMotionHumanReach.IStage<Instant>[] =>
        stages.map(
          (stage, index): IAutoMovieMotionHumanReach.IStage<Instant> => {
            if (index === before.length && stage.type === "goal")
              return { ...stage, goal: chosen.goal, fixedWrist: true };
            const original = later[index - before.length - 1];
            return original?.type === "goal" && moves(original)
              ? {
                  ...original,
                  goal: prepareRigid(context, chosen, original.goal, index)(closed),
                }
              : stage;
          },
        );
      if (reached === undefined) {
        const pinches = prepareBoxAcquisitions(
          context,
          props,
          prop!,
          grasp,
          closed,
        );
        let placed: IGrasp | undefined;
        for (const pinch of pinches) {
          try {
            const trial = joined(arm(bind(pinch)));
            placed = prepareAcquisition(context, props, pinch, closed)(trial);
            if (placed === undefined) continue;
            fitted = trial;
            break;
          } catch (error) {
            if (
              !(error instanceof AutoMovieMotionHumanRefusal) ||
              error.kind !== "reach"
            )
              throw error;
          }
        }
        if (placed === undefined) {
          fitted = joined(arm(bind(grasp)));
          placed = candidate(fitted) ?? refuseAcquisition(props.target.site);
        }
        grasp = placed;
      } else {
        const planned = grasp.socket!;
        grasp = reached;
        const displayed = reached.socket!;
        if (
          later.some(moves) &&
          (AutoMovieEngineVector3.distance(planned.position, displayed.position) >
            AutoMovieEngineFilmTolerance.REFINEMENT ||
            (AutoMovieEngineQuaternion.angle(planned.rotation, displayed.rotation) * 180) /
              Math.PI > AutoMovieEngineRomTolerance)
        ) {
          // Keep the body that admitted the receipt while binding the carry.
          const acquired: IGrasp = {
            ...grasp,
            goal: { ...grasp.goal, margin: { type: "share", share: 1 } },
          };
          const carried = arm(
            bind(acquired),
            AutoMovieMotionHumanAuthoring.over(context, approach.base),
          );
          fitted = joinHumanParts([
            ...approach.base,
            ...carried.base,
            carried.part,
          ]);
          grasp = candidate(fitted) ?? refuseAcquisition(props.target.site);
        }
      }
    }
    const gripFit: IAutoMovieMotionHumanActionContext =
      velocity === undefined || props.beneath === undefined
        ? context
        : AutoMovieMotionHumanAuthoring.over(context, [props.beneath]);
    const reach: IAutoMovieMotionHumanPreparedPart =
      velocity === undefined
        ? fitted
        : {
            ...fitted,
            tracks: fitted.tracks.map(
              (track: IAutoMovieMotionHumanPreparedTrack): IAutoMovieMotionHumanPreparedTrack =>
                track.type === "limb" && track.limb === `${props.side}Arm`
                  ? setGripArrival(gripFit, track, closed, braked!, velocity)
                  : track,
            ),
          };
    const closing: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanHand.close(
        AutoMovieMotionHumanAuthoring.over(context, [reach]),
        {
          phases: props.phases,
          side: props.side,
          target: props.target,
          ...(props.grip === undefined ? {} : { grip: props.grip }),
          start: props.time,
          ...(props.release === undefined ? {} : { end: props.release }),
        },
        props.digits?.open === "closure"
          ? { start: start, peakRatio: peak.value, joints: grasp.open }
          : undefined,
      );
    const close: IAutoMovieMotionHumanPreparedPart = {
      ...closing,
      tracks: closing.tracks.flatMap(
        (track: IAutoMovieMotionHumanPreparedTrack): IAutoMovieMotionHumanPreparedTrack[] => {
          if (track.type !== "joint") return [track];
          if (bones !== undefined && !bones.includes(track.bone)) return [];
          const held = grasp.fingers?.[track.bone];
          if (held === undefined) return [track];
          const read = prepareReadPreparedVector(track.angles);
          return [
            {
              ...track,
              angles: prepareHumanCurve({
                type: "vector",
                keys: track.angles.times.map(
                  (time: number): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
                    type: "stop",
                    time,
                    value: time < closed && track.angles.times.length > 1
                      ? read(time)
                      : { x: held[0], y: held[1], z: held[2] },
                  }),
                ),
              }),
            },
          ];
        },
      ),
    };
    const site: string = props.target.site;
    const entity: string = props.target.entity ?? context.subject;
    const claims: readonly IAutoMovieMotionSlot.IClaim[] =
      AutoMovieMotionHumanSlot.claim(context, {
        phases: props.phases,
        entity,
        site,
        role: "grip",
        side: props.side,
        start: props.time,
        end: props.release ?? "after",
      }).claims;
    const placed: Pick<IAutoMovieMotionHumanPreparedPart, "wears" | "mounts"> =
      props.place === undefined
        ? { wears: [], mounts: [] }
        : prepareHumanCustodyPlaced(
            context,
            prop!,
            props.place.target,
            props.place.bond,
          )(release! / duration);
    return joinHumanParts([
      reach,
      close,
      prepareHumanPart({
        tracks:
          props.digits?.open === "closure"
            ? []
            : preshape(
                context,
                props.side,
                grasp,
                prop,
                { start, end: closed },
                peak.value,
                reach,
              ).filter((track: IAutoMovieMotionHumanPreparedJoint): boolean =>
                bones === undefined || bones.includes(track.bone),
              ),
        events: [
          { name: "grip", time: closed },
          ...(release === undefined
            ? []
            : [{ name: "release", time: release }]),
        ],
        claims: take
          ? claims.map(
              (claim: IAutoMovieMotionSlot.IClaim): IAutoMovieMotionSlot.IClaim => ({
                ...claim,
                custody: "entity",
              }),
            )
          : claims,
        defaults: [
          peak.use,
          ...(laid === undefined ? [] : [laid.use]),
          ...(grasp.defaults ?? []),
        ],
        variations: grasp.variations ?? [],
        contacts: [
          {
            part: `${props.side}Hand`,
            kind: "grip",
            start: closed / duration,
            end: release === undefined ? 1 : release / duration,
            support:
              prop !== undefined
                ? {
                    kind: "prop",
                    subject: prop,
                    ...(attached ? {} : { carries: false }),
                    // Custody's fitted hand path can stop at the opening of
                    // a hold. A moving arrival needs the displayed tangent.
                    ...(velocity === undefined || reach.inputs.length !== 0
                      ? {}
                      : { followDisplayedHand: true }),
                  }
                : {
                    kind: "person",
                    subject: entity,
                    type: "region",
                    region: site as AutoMovieHumanoidRegion,
                  },
          },
        ],
        holds: take
          ? [
              {
                side: props.side,
                prop: prop!,
                start: closed / duration,
                site,
                grip: grasp.kind,
                ...(grasp.axialRoll === undefined
                  ? {}
                  : { axialRoll: grasp.axialRoll }),
                ...(grasp.fingers === undefined
                  ? {}
                  : {
                      fingers: bones === undefined
                        ? grasp.fingers
                        : Object.fromEntries(
                            bones.map((bone: AutoMovieHumanoidBone) => [
                              bone,
                              grasp.fingers![bone],
                            ]),
                          ),
                    }),
                ...(props.use === undefined ? {} : { use: props.use }),
              },
            ]
          : [],
        wears: placed.wears,
        mounts: placed.mounts,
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
   */
  export function together<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.ITogether<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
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
    const left: IAutoMovieMotionHumanPreparedPart = on(context, {
      ...props,
      side: "left",
      along: props.left,
      take: false,
      recourse: [],
    });
    const right: IAutoMovieMotionHumanPreparedPart = on(context, {
      ...props,
      side: "right",
      along: props.right,
      take: false,
      recourse: [],
    });
    // Both hands close and open together, so one hand's events name both, and
    // the performer as a whole holds the handle's slot over the grip.
    return {
      ...joinHumanParts([left, right]),
      events: left.events,
      claims: AutoMovieMotionHumanSlot.claim(context, {
        phases: props.phases,
        entity,
        site,
        role: "grip",
        start: props.time,
        end: props.release,
      }).claims,
    };
  }

  /**
   * Prepares a hand holding a prop's affordance: where the wrist goes, how
   * the hand is turned, how its digits close, and what it may turn freely, read
   * from the prop's displayed frame at a second.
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
   * @param props The site, the hand and the grip kind.
   * @returns The reader, at `t` seconds since the action's start, the instant
   *   the prop's frame is read at: the resolved grip.
   * @throws {AutoMovieMotionHumanRefusal} With kind `reach`, axis `affordance`:
   *   for a site that names no prop, give the prop's subject as
   *   `target.entity`; for a prop that declares no such affordance, name one it
   *   declares; for a prop with no collider shapes, give the prop its shapes;
   *   and for a grasp where a closing digit would end inside the part, choose
   *   another grip kind or affordance.
   */
  export function prepareAt(
    context: IAutoMovieMotionHumanActionContext,
    props: Pick<IAutoMovieMotionHumanGrip.IAt, "target" | "side" | "grip">,
  ): (t: number) => IAutoMovieMotionHumanGrip.IHeld {
    const subject: string = propOf(props.target);
    const wrist: number = context.body.measure.forearm;
    const held: (t: number) => IHumanGripOnHeld = prepareHumanGripOnAt(
      context,
      context.body,
      {
        subject,
        affordance: props.target.site,
        side: props.side,
        ...(props.grip === undefined ? {} : { kind: props.grip }),
        bend: { x: 0, y: 0, z: 0 },
      },
    );
    return (t: number): IAutoMovieMotionHumanGrip.IHeld => {
      const read: IHumanGripOnHeld = held(context.offset + t);
      const goal: IAutoMovieHumanLimbGoal = {
        ...read.goal,
        bend: {
          x: read.goal.point.x,
          y: read.goal.point.y - wrist,
          z: read.goal.point.z,
        },
      };
      const closure: IAutoMovieMotionHumanGrip.ICloseResult =
        prepareCloseHumanGrip(
          context.body,
          props.side,
          props.grip ?? read.target.grip,
        )(
          { point: goal.point, rotation: goal.rotation! },
          read.target.colliders,
        );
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
      prepareHumanGripOnAt(context, context.body, {
        subject,
        affordance: props.target.site,
        side: props.side,
        ...(props.grip === undefined ? {} : { kind: props.grip }),
        bend: { x: 0, y: 0, z: 0 },
      })(0).goal.freedom ?? { type: "fixed" }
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
      return prepareHumanGripOnAt(context, context.body, {
        subject: target.entity!,
        affordance: target.site,
        side: props.side,
        ...(props.grip === undefined ? {} : { kind: props.grip }),
        bend: { x: 0, y: 0, z: 0 },
      })(context.offset).aperture;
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
    return defaulted(context, mechanism).value;
  }

  /**
   * Measure a staged slider's remaining stroke to rest or its forward stop.
   *
   * The named slider must move declared parts over a positive travel. Read its
   * current coordinate at the occurrence offset with the same coupling rules
   * as {@link drive}. Zero travel is valid when the slider is already there.
   *
   * @param context The staged prop reader and the action's first film second.
   * @param props The prop, slider, endpoint and input to name in a refusal.
   * @returns Signed drive travel and unsigned timing distance, in metres.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `axis` when the
   *   slider is incompatible, or `parameter` on `kind` for invalid joint state.
   * @throws {Error} When the occurrence cannot read the prop.
   * @see https://box2d.org/doc_version_2_4/classb2_prismatic_joint.html
   */
  export function measureSlide(
    context: Pick<IAutoMovieMotionHumanActionContext, "prop" | "offset">,
    props: IAutoMovieMotionHumanGrip.IMeasureSlide,
  ): IAutoMovieMotionHumanGrip.ISlideMeasurement {
    const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
    const sites: readonly IAutoMovieAffordance[] = reader.prop.affordances ?? [];
    const slider: IAutoMovieAffordance | undefined = sites.find(
      (site) => site.id === props.site,
    );
    if (
      reader.prop.articulate === undefined ||
      slider?.kind !== "slider" ||
      slider.travel === undefined ||
      slider.travel <= 0 ||
      !slider.parts?.length
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: props.axis,
        value: props.site,
        reason: "the mechanism needs an articulated slider with positive travel and visible parts",
        fix: "declare the prop's slider and the parts it moves",
      });
    const current: number | null = AutoMovieEngineAffordanceArticulation.travel(
      sites,
      reader.state?.(context.offset) ?? {},
      slider.id,
    );
    if (current === null)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "kind",
        value: slider.id,
        reason: `the current state of "${props.prop}" does not determine a valid travel of "${slider.id}"`,
        fix: "give one valid input per coupled degree of freedom in the prop's current state",
      });
    const travel: number = (props.to === "rest" ? 0 : slider.travel) - current;
    return { travel, distance: Math.abs(travel) };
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
   * - `profile`: a minimum-jerk swing of a fixed prop's independent hinge.
   *   Its degrees are relative to the hinge's travel at contact. The profile
   *   starts from zero within the contact window, and its `to` sets the
   *   displacement. Without it the mechanism supplies the stroke amount.
   * - `from`, the instant the arm leaves its entry (the action's start when
   *   absent); `at`, the instant the hand is on the target; `until`, the
   *   instant the move ends (the action's end when absent); `to`, the instant
   *   the arm is back at its entry angles (it stays when absent).
   *
   * On a site that rides a prop's articulation, the articulation's travel
   * moves the site and the hand holds it, read live at every second
   * (`AutoMovieMotionHumanReach.arm` with a `live` goal), so the hand stays on
   * the moving part exactly whatever line or arc the articulation takes. On any
   * other target the hand moves alone: a press goes in against the target's
   * +Y and a slide along its +X, on the straight minimum-jerk path between the
   * hand's goal at `at` and its goal moved by the whole amount at `until`.
   * A free turn keys the hand on a stationary world frame and its final turn
   * about that frame's +Y. A grip surface closes the digits on a site from `at`
   * (`AutoMovieMotionHumanHand.close`), opening at `until` when the arm
   * returns.
   *
   * Result: the arm's reach from `from` to `to` (or the action's end); for a
   * grip on a site, the digits' closure and a `grip` claim of the site for the
   * hand over the move. A grip driving an articulation without a profile marks
   * contact on the moving site from `at` to `until` without carrying the prop.
   * A prop's articulation gets a drive whose travel is
   * the articulation's state at the action's start plus the move's travel on a
   * minimum-jerk move from `at` to `until`. The drive retains both exact
   * stops and holds the final value after `until`. The events are `drive`
   * at `at` and `driven` at `until`.
   *
   * Variation: through the reach; the move itself is the mechanism's.
   *
   * @param context The occurrence's context.
   * @param props The target, the hand surface, the mechanism, the profile and
   *   the instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `at` or `to` for
   *   instants out of clock order, and on `until` for one not after `at`: name
   *   them in order; `parameter` on `mechanism.travel` for a press with no
   *   travel where the target's articulation states none: give the travel;
   *   `parameter` on `mechanism` for a move past the articulation's range, its
   *   feasible range named: move it less; and the refusals of
   *   `AutoMovieMotionHumanReach.arm` and `AutoMovieMotionHumanHand.close`.
   *   A profiled swing needs a gripped handle riding a single fixed hinge.
   *   A free swing requires a target that rides a hinge. A free turn needs a
   *   world frame and accepts less than a half-turn in either direction.
   */
  export function drive<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IDrive<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const duration: number = props.phases.end;
    const side: AutoMovieHumanSide = props.effector.side;
    const start: number =
      props.start === undefined ? 0 : props.phases.time(props.start);
    const held: number = props.phases.time(props.time);
    const end: number =
      props.holdEnd === undefined ? duration : props.phases.time(props.holdEnd);
    const back: number | undefined =
      props.end === undefined ? undefined : props.phases.time(props.end);
    ordered("at", start, held, false);
    ordered("until", held, end, true);
    if (back !== undefined) ordered("to", end, back, true);
    if (props.profile !== undefined)
      return prepareHumanGripFixedHingeDriveProfile(context, props, {
        profile: props.profile,
        start,
        held,
        end,
        back,
        duration,
      });
    const driven: IDriven | undefined = articulation(context, props);
    if (
      driven === undefined &&
      (props.mechanism.type === "swing" ||
        (props.mechanism.type === "turn" && props.target.type !== "world"))
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: props.mechanism.type === "swing" ? "mechanism.hinge" : "target",
        value: props.target,
        reason: "the angular drive has no supported hinge or turn frame",
        fix: "name the moving site of the prop's articulation, or a world frame for a free turn",
      });
    const amount: number = mechanismAmount(props.mechanism, driven);
    if (driven !== undefined) ranged(driven, amount);
    if (
      driven === undefined &&
      props.mechanism.type === "turn" &&
      Math.abs(amount) >= 180
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "mechanism.angle",
        value: amount,
        feasible: { kind: "range", minimum: -180, maximum: 180, unit: "deg", open: "both" },
        reason: "a free turn follows the shorter arc between its keyed poses",
        fix: "give the turn less than half a revolution",
      });
    const goal: IAutoMovieMotionHumanEffectorGoal = {
      effector: props.effector,
      target: props.target,
    };
    // A driven site carries the hand. A free mechanism moves or turns the
    // hand's final goal in the target's frame.
    const stages: IAutoMovieMotionHumanReach.IStage<Instant>[] =
      driven !== undefined
        ? [
            {
              type: "goal",
              goal: { ...goal, track: "live" },
              start: props.time,
              ...(props.holdEnd === undefined ? {} : { end: props.holdEnd }),
            },
          ]
        : [
            { type: "goal", goal, start: props.time },
            {
              type: "goal",
              goal: {
                ...goal,
                target: {
                  type: "offset",
                  of: props.target,
                  transform: {
                    position:
                      props.mechanism.type === "press"
                        ? { x: 0, y: -amount, z: 0 }
                        : props.mechanism.type === "slide"
                          ? { x: amount, y: 0, z: 0 }
                          : IDENTITY.position,
                    rotation:
                      props.mechanism.type === "turn"
                        ? AutoMovieEngineQuaternion.prepareAxisAngle(UP)(amount)
                        : IDENTITY.rotation,
                  },
                },
              },
              start: props.holdEnd ?? ("end" as Instant),
            },
          ];
    const released: boolean = back !== undefined && props.holdEnd !== undefined;
    const gripTarget: IAutoMovieMotionFrameTargetSite | undefined =
      props.target.type === "site" &&
      (props.effector.surface ?? "palm") === "grip"
        ? props.target
        : undefined;
    const gripping: readonly IAutoMovieMotionHumanPreparedPart[] =
      gripTarget !== undefined
        ? [
            AutoMovieMotionHumanHand.close(context, {
              phases: props.phases,
              side,
              target: gripTarget,
              start: props.time,
              ...(released ? { end: props.holdEnd } : {}),
            }),
            AutoMovieMotionHumanSlot.claim(context, {
              phases: props.phases,
              entity: gripTarget.entity ?? context.subject,
              site: gripTarget.site,
              role: "grip",
              side,
              start: props.time,
              end: released ? props.holdEnd! : "after",
            }),
          ]
        : [];
    return joinHumanParts([
      AutoMovieMotionHumanReach.arm(context, {
        phases: props.phases,
        side,
        stages,
        ...(props.start === undefined ? {} : { start: props.start }),
        ...(props.end === undefined ? {} : { back: props.end }),
      }),
      ...gripping,
      prepareHumanPart({
        contacts:
          driven !== undefined && gripTarget !== undefined
            ? [
                {
                  part: `${side}Hand`,
                  kind: "grip",
                  start: held / duration,
                  end: end / duration,
                  support: {
                    kind: "prop",
                    subject: driven.prop,
                    point: gripTarget.site,
                    carries: false,
                  },
                },
              ]
            : [],
        events: [
          { name: "drive", time: held },
          { name: "driven", time: end },
        ],
        drives:
          driven === undefined
            ? []
            : [
                {
                  prop: driven.prop,
                  articulation: driven.articulation,
                  // The travel from where the articulation rests as the
                  // action enters, on a minimum-jerk move between two stops
                  // (Flash and Hogan 1985), held at its end after.
                  travel: prepareHumanStopScalarCurve(
                    { type: "stop", time: held, value: driven.base },
                    { type: "stop", time: end, value: driven.base + amount },
                  ),
                },
              ],
      }),
    ]);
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
   * @returns The part: the body's motion read by time, its events and contacts, and
   *   the driven articulation's travel.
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
  ): IAutoMovieMotionHumanGrip.IOperation {
    const action: IAutoMovieMotionHumanActionPlan = operateLaw.plan({
      ...context,
      params: props,
    });
    const motion = planHumanAction(action, context);
    const channels: IAutoMovieMotionHumanActionPlan["channels"] =
      action.channels;
    return {
      ...prepareHumanPlan(
        motion,
        context.carrier === undefined || channels === undefined
          ? undefined
          : {
              name: "operate",
              channels: HUMAN_CHANNEL_ORDER.filter(
                (channel) => channels.includes(channel),
              ),
              start: 0,
              end: motion.end,
            },
      ),
      end: motion.end,
      ...(action.contact === undefined ? {} : { decisive: action.contact }),
    };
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
    return defaulted(context, mechanismOf(props.mechanism.type).duration)
      .value;
  }

  /**
   * A hand gathering a soft prop: the fingers close into the cloth wherever
   * another part brings the hand, hold it, and let go.
   *
   * Use it for a cover drawn up over a body, a towel pulled off a rail, a
   * curtain drawn: a soft prop with no rigid site to grasp, whose nearest
   * particle binds to the hand while the grip lasts. Name `particle` to take a
   * particular free material point that the displayed socket reaches. A trace
   * of `AutoMovieMotionHumanReach.arm` moves the hand; for a rigid site the
   * digits close on, use `on`.
   *
   * Inputs: `prop`, the soft prop's subject; `side`, the hand; `from`, the
   * instant the fingers start to close (`at` when absent), so a hand brought
   * down onto cloth over a body arrives gathered; `at`, the instant the fingers
   * are closed in the cloth; `until`, the instant they let go.
   *
   * Result: the hand's fist as `AutoMovieMotionHumanHand.shape` prepares it
   * from `from` to `until`, rising over the window's first tenth and falling
   * over its last; a `grip` contact window on the prop over the same span, by
   * which the soft prop binds the chosen or nearest particle when the grip
   * closes. No event, slot claim or default: a soft prop has no rigid site
   * to claim. Skill and seed change nothing.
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
   *   instants in order. A material grip requires a soft prop. Performance
   *   preparation refuses an unavailable particle or one outside the contact bound.
   */
  export function soft<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.ISoft<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const duration: number = props.phases.end;
    const start: number = props.phases.time(props.time);
    const end: number = props.phases.time(props.end);
    if (props.start !== undefined)
      ordered("at", props.phases.time(props.start), start, false);
    ordered("until", start, end, true);
    if (
      props.particle !== undefined &&
      context.prop(props.prop).prop.soft === undefined
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: props.prop,
        reason: "a material particle must belong to a soft prop",
        fix: "name a prop with a soft domain",
      });
    return joinHumanParts([
      AutoMovieMotionHumanHand.shape(context, {
        phases: props.phases,
        side: props.side,
        shape: "fist",
        start: props.start ?? props.time,
        end: props.end,
      }),
      prepareHumanPart({
        contacts: [
          {
            part: `${props.side}Hand`,
            kind: "grip",
            start: start / duration,
            end: end / duration,
            support: {
              kind: "prop",
              subject: props.prop,
              ...(props.particle === undefined ? {} : { materialParticle: props.particle }),
            },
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
  kind: AutoMovieGripKind;
  axialRoll?: boolean;
  opposedPads?: true;
  aperture?: number;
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

/* Verify the material digits on the wrist the prepared arm displays. */
function prepareAcquisition<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  grasp: IGrasp,
  closed: number,
): (part: IAutoMovieMotionHumanPreparedPart) => IGrasp | undefined {
  const { body } = context;
  const hand = `${props.side}Hand` as const;
  const index = AutoMovieEngineBoneIndex[hand];
  const read = body.poseResolution.prepareBones([hand]);
  const assemble = prepareAssembleHumanPosture(body);
  const close = prepareCloseHumanGrip(body, props.side, grasp.kind);
  const digits = props.digits?.close ?? HUMAN_GRIP_CLOSING[grasp.kind];
  const local = AutoMovieEngineRigidTransform.prepareRelative(
    AutoMovieMotionHumanFrame.prepareAt(context, { target: props.target })(closed),
  );
  const rest = readGripSocket(body, props.side);
  const colliders = grasp.colliders ?? [];
  const box =
    grasp.opposedPads === true && colliders[0]?.shape.kind === "box"
      ? colliders[0]
      : undefined;
  const measure =
    box === undefined
      ? undefined
      : prepareSelectiveSetDownGripMeasure(body, props.side);
  return (part) => {
    const posed = prepareHumanBeneath(
      AutoMovieMotionHumanAuthoring.over(context, [part]),
    )(humanOutgoingTrackSecond(closed, props.phases.end));
    const pose = assemble(posed).pose;
    const bone = read.map(pose)[index]!;
    const wrist = { point: bone.worldPosition, rotation: bone.worldRotation };
    let held: IGrasp["fingers"];
    if (box?.shape.kind === "box" && measure !== undefined) {
      const fingers = grasp.fingers ?? {};
      const bones = body.poseResolution.resolveMap({
        ...pose,
        joints: [
          ...pose.joints.filter(({ bone }) => fingers[bone] === undefined),
          ...Object.entries(fingers).map(([bone, angles]) =>
            body.projection.values(
              bone as AutoMovieHumanoidBone,
              angles[0],
              angles[1],
              angles[2],
            ),
          ),
        ],
      });
      const received = measure(bones);
      if (
        !received.selected(box.shape, box.frame) ||
        !received.clear(box.shape, box.frame)
      )
        return undefined;
      held = fingers;
    } else {
      const fingers = close(wrist, colliders);
      const touches = (digit: IAutoMovieMotionHumanGrip.Digit): boolean =>
        (fingers.gaps[digit] ?? Infinity) <= AutoMovieEngineFilmTolerance.SITE;
      if (
        digits.some((digit) =>
          (fingers.gaps[digit] ?? -Infinity) < -AutoMovieEngineFilmTolerance.RIGID,
        )
      )
        return undefined;
      if (digits.includes("Thumb") && !touches("Thumb")) return undefined;
      if (
        digits.some((digit) => digit !== "Thumb") &&
        !digits.some((digit) => digit !== "Thumb" && touches(digit))
      )
        return undefined;
      held = fingers.joints;
    }
    return acquiredGrip(grasp, props.target, local, rest, wrist, held);
  };
}

/* A rigid box offers opposed faces at the material grip's declared aperture. */
function prepareBoxAcquisitions<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  subject: string,
  grasp: IGrasp,
  closed: number,
): IGrasp[] {
  const [collider, extra] = grasp.colliders ?? [];
  if (
    grasp.kind !== "precision" ||
    collider?.shape.kind !== "box" ||
    extra !== undefined ||
    grasp.aperture === undefined ||
    Math.abs(2 * collider.shape.halfExtents.x - grasp.aperture) >
      AutoMovieEngineFilmTolerance.REFINEMENT
  )
    return [];
  const shape = collider.shape;
  let pinch: ReturnType<typeof prepareSelectiveSetDownPinch>;
  try {
    pinch = prepareSelectiveSetDownPinch(context.body, props.side, shape);
  } catch (error) {
    if (
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" &&
      error.axis === "item"
    )
      return [];
    throw error;
  }
  if (pinch?.item === undefined) return [];
  const wristAt = AutoMovieEngineRigidTransform.prepareParent(pinch.item);
  const local = AutoMovieEngineRigidTransform.prepareRelative(
    AutoMovieMotionHumanFrame.prepareAt(context, { target: props.target })(closed),
  );
  const rest = readGripSocket(context.body, props.side);
  const symmetry = context.prop(subject).prop.affordances?.find(
    ({ id }) => id === props.target.site,
  )?.symmetry;
  const frames = [collider.frame];
  if (symmetry === "round" || symmetry === "half") {
    const world = AutoMovieEngineRigidTransform.prepareCompose(collider.frame)(
      shape.transform,
    );
    frames.push(
      AutoMovieEngineRigidTransform.prepareParent(shape.transform)({
        position: world.position,
        rotation: AutoMovieEngineQuaternion.multiply(
          world.rotation,
          prepareHandBackTurn(180),
        ),
      }),
    );
  }
  return frames.map((frame) => {
    const wrist = wristAt(frame);
    return acquiredGrip(
      { ...grasp, opposedPads: true },
      props.target,
      local,
      rest,
      { point: wrist.position, rotation: wrist.rotation },
      pinch.joints,
    );
  });
}

/* Bind an acquisition's whole displayed wrist frame to its prop site. */
function acquiredGrip(
  grasp: IGrasp,
  site: IAutoMovieMotionFrameTargetSite,
  local: (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform,
  rest: ReturnType<typeof readGripSocket>,
  wrist: IAutoMovieMotionHumanHand.IWrist,
  fingers: IGrasp["fingers"],
): IGrasp {
  const socket: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.add(
      wrist.point,
      AutoMovieEngineQuaternion.rotateVector(wrist.rotation, rest.point),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(wrist.rotation, rest.aligned),
    ),
  };
  const approach = grasp.goal.approach;
  return {
    ...grasp,
    hand: wrist.rotation,
    fingers,
    socket,
    goal: {
      ...grasp.goal,
      target: { type: "offset", of: site, transform: local(socket) },
      ...(approach === undefined || grasp.socket === undefined
        ? {}
        : {
            approach: AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.inverse(socket.rotation),
                grasp.socket.rotation,
              ),
              approach,
            ),
          }),
    },
  };
}

/* A reached hand still needs a material grasp before it can take custody. */
function refuseAcquisition(site: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "affordance",
    value: site,
    feasible: null,
    reason: "the displayed fingers cannot take the selected grip",
    fix: "bring the body within reach or choose another grasp",
  });
}

/* The grip socket and its normal-and-forward turn in the hand's rest frame. */
function readGripSocket(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): { point: IAutoMovieVector3; aligned: IAutoMovieQuaternion } {
  const socket = HumanHand.prepareOffset(body, side, "grip")();
  return {
    point: socket.point,
    aligned: prepareAlignHumanHandSurface({ normal: UP, forward: AHEAD })(
      socket,
    ),
  };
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
    elite: PREHENSION_APERTURE_INTERCEPT,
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
 * A grasp of a prop's affordance, read at the closing second: the wrist the grasp
 * takes there (`prepareAt`), carried into the site's frame as the grip socket's frame,
 * so the arm's goal rides the site rigidly; the freedom the affordance leaves,
 * or the author's, its slide moved with `along`; the preshape opened to the
 * peak aperture for the grasped width from the closed fingers.
 */
function prepareAffordance<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  reader: IAutoMovieMotionHumanPropReader,
  start: number,
  take: boolean,
): (t: number) => IGrasp {
  const prop: string = reader.prop.subject;
  const declared: IAutoMovieAffordance | undefined = (
    reader.prop.affordances ?? []
  ).find((a: IAutoMovieAffordance): boolean => a.id === props.target.site);
  if (declared === undefined)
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
  const placements: (t: number) => IAutoMovieRigidTransform[] =
    preparePlacements(context, props, prop);
  // The preshape's safety margin at the performer's skill: a novice opens
  // wider. The closure and its refusal do not read it.
  const margin: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, {
      range: apertureMargin(),
    });
  // The grip socket in the hand, and its turn whose +Y and +Z are the socket's
  // normal and forward, the alignment the reach reads a hand surface's goal by.
  const gripSocket = prepareHeld(() => readGripSocket(context.body, props.side));
  const siteFrame: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target: props.target });
  const propFrame: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "root", entity: prop },
    });
  const shift: number =
    props.along === undefined
      ? 0
      : alongGrip(context, props, declared, siteFrame, start, props.along);
  const choosing: IAutoMovieMotionHumanActionContext =
    shift === 0 ? context : atGripPoint(context, reader, declared, shift);
  // The hand arrives along the grasp's approach, its last stretch straight
  // along it (the `place.setback` default), so the open digits come onto the
  // part from the side the grasp closes on and never sweep through it; the
  // approach is carried into the grip socket's frame the goal is laid in.
  const setback: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "place.setback" });
  const preshape: ReturnType<typeof prepareOpenHandPreshape> =
    prepareOpenHandPreshape(context.body, props.side);
  return (t: number): IGrasp => {
    const rides: IAutoMovieRigidTransform[] = placements(t);
    const options: IHumanGripChoiceProps = {
      prop,
      site: props.target.site,
      side: props.side,
      ...(props.grip === undefined ? {} : { grip: props.grip }),
      ...(props.use === undefined ? {} : { use: props.use }),
      time: t,
      ...(rides.length === 0 ? {} : { rides }),
    };
    let chosen: IHumanGripChoiceChosen = motionHumanGripChoice(
      choosing,
      options,
    );
    const close = prepareCloseHumanGrip(context.body, props.side, chosen.grip);
    let closure: IAutoMovieMotionHumanGrip.ICloseResult =
      close(chosen.wrist, chosen.colliders);
    const calibrated = calibrateGripCapsule(
      context,
      reader,
      declared,
      shift,
      options,
      chosen,
      closure,
      close,
    );
    if (calibrated !== undefined) {
      chosen = calibrated.chosen;
      closure = calibrated.closure;
    }
    const inside: [string, number] | undefined = Object.entries(
      closure.gaps,
    ).find(([digit, gap]: [string, number | undefined]): boolean =>
      (props.digits?.close === undefined ||
        props.digits.close.includes(digit as IAutoMovieMotionHumanGrip.Digit)) &&
      (gap ?? 0) < 0) as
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
    const held: IHeldGrasp = {
      point: chosen.wrist.point,
      rotation: chosen.wrist.rotation,
      joints: closure.joints,
      aperture: chosen.aperture,
      freedom: chosen.freedom,
    };
    const rotation: IAutoMovieQuaternion = held.rotation;
    const rest: ReturnType<typeof gripSocket> = gripSocket();
    const socket: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.add(
        held.point,
        AutoMovieEngineQuaternion.rotateVector(rotation, rest.point),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(rotation, rest.aligned),
      ),
    };
    const site: IAutoMovieRigidTransform = siteFrame(t);
    const offset: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareRelative(site)(socket);
    const freedom: IAutoMovieMotionContactFreedom | undefined =
      gripSlide(props.freedom ?? held.freedom, shift, rotation, site);
    const axialRoll: boolean | undefined = take
      ? freedom?.type === "cylinder" &&
        held.freedom?.type === "cylinder" &&
        Math.abs(
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.normalize(freedom.axis),
            held.freedom.axis,
          ),
        ) >= Math.cos((AutoMovieEngineRomTolerance * Math.PI) / 180)
      : undefined;
    return {
      side: props.side,
      kind: chosen.grip,
      aperture: held.aperture,
      ...(axialRoll === undefined ? {} : { axialRoll }),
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
      socket: AutoMovieEngineRigidTransform.prepareCompose(site)(offset),
      prop: propFrame(t),
      open: preshape(held.joints, held.aperture, margin.value).joints,
      fingers: held.joints,
      colliders: chosen.colliders,
      variations: [margin.use],
    };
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

/** The digits this grip may write. An omitted selection keeps the full grip. */
function gripDigitBones(
  side: AutoMovieHumanSide,
  kind: AutoMovieGripKind,
  digits: readonly IAutoMovieMotionHumanGrip.Digit[] | undefined,
): readonly AutoMovieHumanoidBone[] | undefined {
  if (digits === undefined) return undefined;
  const allowed: readonly IAutoMovieMotionHumanGrip.Digit[] = HUMAN_GRIP_CLOSING[kind];
  if (
    digits.length === 0 ||
    digits.some((digit, i): boolean => !allowed.includes(digit) || digits.indexOf(digit) !== i)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "digits.close",
      value: digits.join(", "),
      feasible: { kind: "alternatives", values: allowed },
      reason: `a ${kind} grip needs at least one distinct participating digit`,
      fix: "name distinct digits of this grip kind",
    });
  return digits.flatMap(prepareHumanGripBones(side));
}

/** The fitted wrist and angles of a calibrated capsule grasp. */
interface ICalibratedGrip {
  chosen: IHumanGripChoiceChosen;
  closure: IAutoMovieMotionHumanGrip.ICloseResult;
}

/**
 * Take a rigid capsule on the calibrated closing key when the nominal digits
 * embed. The pickup calibration seats the thumb and index against the actual
 * capsule, with the wider candidate used only to give those digits room.
 */
function calibrateGripCapsule(
  context: IAutoMovieMotionHumanActionContext,
  reader: IAutoMovieMotionHumanPropReader,
  affordance: IAutoMovieAffordance,
  shift: number,
  options: IHumanGripChoiceProps,
  nominal: IHumanGripChoiceChosen,
  closure: IAutoMovieMotionHumanGrip.ICloseResult,
  close: ReturnType<typeof prepareCloseHumanGrip>,
): ICalibratedGrip | undefined {
  const collider = nominal.colliders[0];
  if (
    nominal.grip !== "power" ||
    options.use !== undefined ||
    nominal.colliders.length !== 1 ||
    collider?.shape.kind !== "capsule" ||
    Math.abs(nominal.aperture - 2 * collider.shape.radius) >= 1e-8 ||
    !Object.values(closure.gaps).some((gap): boolean => gap !== undefined && gap < -0.001)
  )
    return undefined;
  // The pickup grasp plan uses the same 6 mm increase for the candidate wrist
  // while measuring the original collider.
  const chosen: IHumanGripChoiceChosen = motionHumanGripChoice(
    atGripPoint(context, reader, affordance, shift, nominal.aperture + 0.006),
    options,
  );
  const held: IAutoMovieMotionHumanGrip.ICloseResult = close(
    chosen.wrist,
    nominal.colliders,
  );
  const joints: IAutoMovieMotionHumanPosture["joints"] | undefined =
    preparePickUpDigitTrajectory(context.body, options.side, collider).close(
      chosen.wrist,
      held.joints,
      readPrehensionAperture(nominal.aperture),
    );
  return joints === undefined
    ? undefined
    : {
        chosen: { ...chosen, aperture: nominal.aperture },
        closure: { joints, gaps: {} },
      };
}

/**
 * A grasp of a body site (a partner's palm, one's own wrist): the palm laid on
 * the site against its outward normal, held fixed unless the author frees it,
 * the preshape the flat hand.
 */
function body<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  time: number,
): IGrasp {
  return {
    side: props.side,
    kind: props.grip ?? "power",
    goal: prepareHumanGripBodyGoal(context, props, time),
    hand: undefined,
    socket: undefined,
    prop: undefined,
    open: HumanHandShape(props.side, "flat"),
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
function preparePlacements<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  prop: string,
): (t: number) => IAutoMovieRigidTransform[] {
  const stages: readonly {
    time: number;
    carried: (t: number) => IAutoMovieRigidTransform | undefined;
  }[] = (props.stages ?? []).map(
    (stage: IAutoMovieMotionHumanReach.IStage<Instant>) => ({
      time: props.phases.time(stage.start),
      carried: prepareCarriedBy(context, stage, prop),
    }),
  );
  return (t: number): IAutoMovieRigidTransform[] =>
    stages.flatMap(({ time, carried }): IAutoMovieRigidTransform[] => {
      if (time < t) return [];
      const motion: IAutoMovieRigidTransform | undefined = carried(t);
      return motion !== undefined && !rests(motion) ? [motion] : [];
    });
}

/**
 * Whether a later stage keeps the prop just gripped where the hand closed on
 * it: a held stage on a fixed world frame whose motion of the prop is none.
 */
function prepareStill<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  stage: IAutoMovieMotionHumanReach.IStage<Instant>,
  prop: string,
): (t: number) => boolean {
  const carried: (t: number) => IAutoMovieRigidTransform | undefined =
    prepareCarriedBy(context, stage, prop);
  return (t: number): boolean => {
    const motion: IAutoMovieRigidTransform | undefined = carried(t);
    return motion !== undefined && rests(motion);
  };
}

/**
 * The world motion a later held stage gives the prop just gripped, laying it on
 * a fixed world frame: the frame the stage lays its point on, behind the
 * opposition a contact takes, less that point at the closure. None for any
 * other stage.
 */
function prepareCarriedBy<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  stage: IAutoMovieMotionHumanReach.IStage<Instant>,
  prop: string,
): (t: number) => IAutoMovieRigidTransform | undefined {
  if (stage.type !== "goal") return (): undefined => undefined;
  const goal: IAutoMovieMotionHumanEffectorGoal = stage.goal;
  const effector: IAutoMovieMotionHumanEffectorGoal["effector"] = goal.effector;
  if (
    effector.type !== "held" ||
    effector.prop !== prop ||
    effector.axis !== undefined ||
    goal.target.type !== "world"
  )
    return (): undefined => undefined;
  const point: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, {
      target:
        effector.site === undefined
          ? { type: "root", entity: prop }
          : { type: "site", entity: prop, site: effector.site },
    });
  const contact: boolean = (goal.align ?? "frame") === "contact";
  const laid: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(
      AutoMovieEngineRigidTransform.prepareCompose(goal.target.transform)(
        goal.offset ?? IDENTITY,
      ),
    )(contact ? OPPOSED : IDENTITY);
  const compose: (
    local: IAutoMovieRigidTransform,
  ) => IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(laid);
  return (t: number): IAutoMovieRigidTransform =>
    compose(AutoMovieEngineRigidTransform.prepareRelative(point(t))(IDENTITY));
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
function prepareRigid(
  context: IAutoMovieMotionHumanActionContext,
  grasp: IGrasp,
  goal: IAutoMovieMotionHumanEffectorGoal,
  i: number,
): (t: number) => IAutoMovieMotionHumanEffectorGoal {
  const effector: IAutoMovieMotionHumanEffectorGoal["effector"] = goal.effector;
  const socket: IAutoMovieRigidTransform | undefined = grasp.socket;
  const gripped: IAutoMovieRigidTransform | undefined = grasp.prop;
  if (
    effector.type !== "held" ||
    effector.axis !== undefined ||
    socket === undefined ||
    gripped === undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `stages[${i}].goal.effector`,
      value: effector.type,
      reason:
        "a prop gripped in this act is moved by laying its point, not by a held line",
      fix: "lay the prop's point on the stage's frame, or grip the prop in an earlier action",
    });
  const point: (t: number) => IAutoMovieRigidTransform =
    effector.site === undefined
      ? (): IAutoMovieRigidTransform => gripped
      : AutoMovieMotionHumanFrame.prepareAt(context, {
          target: { type: "site", entity: effector.prop, site: effector.site },
        });
  const contact: boolean =
    (goal.align ?? (goal.target.type === "site" ? "contact" : "frame")) ===
    "contact";
  const offset: IAutoMovieRigidTransform = goal.offset ?? IDENTITY;
  const approach: IAutoMovieVector3 = goal.approach ?? { x: 0, y: -1, z: 0 };
  const opposed: (
    local: IAutoMovieRigidTransform,
  ) => IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(
    contact ? OPPOSED : IDENTITY,
  );
  const offsetBy: (
    local: IAutoMovieRigidTransform,
  ) => IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(offset);
  return (t: number): IAutoMovieMotionHumanEffectorGoal => {
    // The socket in the point's frame, behind the opposition a contact takes.
    const carried: IAutoMovieRigidTransform = opposed(
      AutoMovieEngineRigidTransform.prepareRelative(point(t))(socket),
    );
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      carried.rotation,
    );
    return {
      ...goal,
      effector: { type: "hand", side: grasp.side, surface: "grip" },
      offset: offsetBy(carried),
      align: "frame",
      approach: AutoMovieEngineQuaternion.rotateVector(inverse, approach),
    };
  };
}

/** The goal that sets a gripped prop down, and the default it read. */
interface ILaid {
  goal: IAutoMovieMotionHumanEffectorGoal;
  use: IAutoMovieMotionHumanDefault.IUse;
}

/**
 * The goal that sets a gripped prop down on its destination, as
 * `AutoMovieMotionHumanCustody.place` sets a held one down: the prop's `via`
 * site (its origin when absent) laid on the destination's frame, opposed to a
 * worn region's surface when no offset is given and free to spin on it, with
 * the `place.setback` default's straight last stretch and the same retreat.
 */
function prepareLaid(
  context: IAutoMovieMotionHumanActionContext,
  grasp: IGrasp,
  prop: string,
  place: IAutoMovieMotionHumanGrip.IPlace,
): (t: number) => ILaid {
  const setback: IAutoMovieMotionHumanDefault.INumbered = defaulted(
    context,
    "place.setback",
  );
  const flat: boolean =
    place.target.type === "wear" && place.target.offset === undefined;
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: {
      type: "held",
      prop,
      ...(place.via === undefined ? {} : { site: place.via }),
    },
    target: humanCustodyFrame(place.target),
    align: flat ? "contact" : "frame",
    setback: setback.value,
    retreat: setback.value,
    track: "frozen",
  };
  if (place.freedom !== undefined) {
    const freedom: IAutoMovieMotionContactFreedom = place.freedom;
    return (): ILaid => ({ goal: { ...goal, freedom }, use: setback.use });
  }
  if (!flat) return (): ILaid => ({ goal, use: setback.use });
  const point: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, {
      target:
        place.via === undefined
          ? { type: "root", entity: prop }
          : { type: "site", entity: prop, site: place.via },
    });
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    grasp.hand!,
  );
  return (t: number): ILaid => ({
    goal: {
      ...goal,
      freedom: {
        type: "slab",
        // The laid site's +Y, into the surface, in the closed hand's frame.
        normal: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineQuaternion.rotateVector(point(t).rotation, UP),
        ),
      },
    },
    use: setback.use,
  });
}

/**
 * The hand's preshape on the way to a grasp, as one joint track per digit
 * bone: the digits open toward the open shape from the arm's leaving, fully
 * open at the peak share of the transport, and are given back to the closure
 * by the closing instant (Jeannerod 1984). Each track replaces the digits
 * beneath it under its own weight, so two hands gripping in one act (a
 * plough's two handles, a barbell) each keep their own.
 *
 * Without a part to clear, the open shape is held while the weight rises from
 * the arm's leaving to the peak and falls to the closing instant, each a
 * minimum-jerk stop. On a part with colliders the digits never enter it before
 * the closure, as a grasp planner opens the hand, approaches to contact and
 * only then closes it (GraspIt! `83a6d4c`, `src/DBase/graspit_db_planner.cpp`,
 * `testGraspDynamic`): the weight rises to the peak and holds, and the digits
 * take the cleared closure's keys (`clearPreshape`) from the peak to the
 * closing instant, where they meet the closed digits the hold keeps.
 */
function preshape(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  grasp: IGrasp,
  prop: string | undefined,
  window: { start: number; end: number },
  peak: number,
  reach: IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPreparedJoint[] {
  const { start, end } = window;
  const top: number = start + peak * Math.max(0, end - start);
  const colliders:
    | readonly IAutoMovieCurlChainUntilContact.ICollider[]
    | undefined = grasp.colliders;
  if (
    colliders === undefined ||
    colliders.length === 0 ||
    grasp.fingers === undefined ||
    end <= top
  )
    return digitTracks(
      [{ time: top, joints: grasp.open }],
      weightKeys([
        { time: start, value: 0 },
        { time: top, value: 1 },
        { time: end, value: 0 },
      ]),
      window,
    );
  return digitTracks(
    clearPreshape(
      context,
      side,
      grasp.open,
      grasp.fingers,
      colliders,
      prop,
      { start: top, end },
      reach,
    ),
    weightKeys([
      { time: start, value: 0 },
      { time: top, value: 1 },
    ]),
    window,
  );
}

/**
 * A weight's stop keys through its points; a point at or before the one
 * before it takes that one's place, so a rise or fall of no length is a step.
 */
function weightKeys(
  points: readonly { time: number; value: number }[],
): AutoMovieEngineMotionKeyCurve.IKey[] {
  const keys: AutoMovieEngineMotionKeyCurve.IKey[] = [];
  for (const { time, value } of points) {
    if (keys.length !== 0 && time <= keys[keys.length - 1]!.time) keys.pop();
    keys.push({ type: "stop", time, value });
  }
  return keys;
}

/**
 * One joint track per digit bone the keyed shapes set, replacing the digits
 * beneath under the weight: the first and the last shape stops, the others
 * passes.
 */
function digitTracks(
  shapes: readonly IDigitKey[],
  weight: readonly AutoMovieEngineMotionKeyCurve.IKey[],
  window: { start: number; end: number },
): IAutoMovieMotionHumanPreparedJoint[] {
  // Every shape sets the same digit bones but for a flat hand's opening, so
  // each bone is taken at its first appearance.
  const all: readonly AutoMovieHumanoidBone[] = shapes.flatMap(
    (shape: IDigitKey): AutoMovieHumanoidBone[] =>
      Object.keys(shape.joints) as AutoMovieHumanoidBone[],
  );
  const bones: readonly AutoMovieHumanoidBone[] = all.filter(
    (bone: AutoMovieHumanoidBone, i: number): boolean =>
      all.indexOf(bone) === i,
  );
  return bones.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
      prepareHumanJointTrack({
        start: window.start,
        end: window.end,
        weight,
        bone,
        blend: "replace",
        angles: shapes.map(
          (
            shape: IDigitKey,
            i: number,
          ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const angles: readonly [number, number, number] = shape.joints[
              bone
            ] ?? [0, 0, 0];
            return {
              type: i === 0 || i === shapes.length - 1 ? "stop" : "pass",
              time: shape.time,
              value: { x: angles[0], y: angles[1], z: angles[2] },
            };
          },
        ),
      }),
  );
}

/** The digits' clinical angles at one key of a preshape. */
interface IDigitKey {
  time: number;
  joints: IAutoMovieMotionHumanPosture["joints"];
}

/**
 * The digits' keys of a preshape's opening and closure clear of the grasped
 * part, on the arm's prepared path (`preshape`). The wrist and the hand's
 * rotation are read from the reach's limb track in its input's frame, and the
 * part's colliders follow the prop's frame, at `CLEAR_SPANS` even spans from
 * the peak aperture to the closing instant. The open shape is the least blend
 * from the aperture's toward the flat hand whose digits clear the part at
 * every one of those knots before the closing instant. At each knot the
 * closure's ratio is bisected to the most that stays clear, the closing
 * instant's held at 1; a middle knot is added wherever the bound interpolated
 * there misses the exact one by more than `CLEAR_SHARE`, to `CLEAR_DEPTH`
 * halvings (AutoKnots' error-bounded refinement), and the bound is made to
 * rise only, so no digit opens again. Each knot keys the closure at its
 * minimum-jerk share under that bound: the opened shape at the peak, the
 * closed digits at the closing instant.
 */
function clearPreshape(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  open: IAutoMovieMotionHumanPosture["joints"],
  fingers: IAutoMovieMotionHumanPosture["joints"],
  colliders: readonly IAutoMovieCurlChainUntilContact.ICollider[],
  prop: string | undefined,
  window: { start: number; end: number },
  reach: IAutoMovieMotionHumanPreparedPart,
): IDigitKey[] {
  const { start, end } = window;
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const body: IAutoMovieMotionHumanBody = context.body;
  const limb: IAutoMovieMotionHumanPreparedLimb = armTrack(reach, side);
  const input: IAutoMovieMotionHumanPreparedInput | undefined =
    limb.input === undefined
      ? undefined
      : reach.inputs.find(
          (named: IAutoMovieMotionHumanPreparedInput): boolean =>
            named.name === limb.input,
        );
  const bonesOf: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const digits: readonly AutoMovieHumanoidBone[] =
    HUMAN_GRIP_CLOSING.power.flatMap(
      (digit: IAutoMovieMotionHumanGrip.Digit): AutoMovieHumanoidBone[] =>
        bonesOf(digit),
    );
  const position: (t: number) => IAutoMovieVector3 =
    prepareReadPreparedVector(limb.position);
  const rotation: (t: number) => IAutoMovieQuaternion =
    prepareReadPreparedRotation(limb.rotation);
  const closed: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of digits)
    if (fingers[bone] !== undefined) closed[bone] = fingers[bone]!;
  const clearing: ReturnType<typeof prepareHumanGripClearance> =
    prepareHumanGripClearance(body, side);
  // The farthest a digit's surface reaches from the wrist: the hand's length,
  // and half its breadth for the phalanges' radii and the thumb's spread.
  const most: number = body.measure.hand + body.measure.handBreadth / 2;
  const reader: IAutoMovieMotionHumanPropReader | undefined =
    prop === undefined ? undefined : context.prop(prop);
  const closing: IAutoMovieRigidTransform | undefined = reader?.frame(
    context.offset + end,
  );
  const held: ((t: number) => IAutoMovieRigidTransform) | undefined =
    input === undefined
      ? undefined
      : AutoMovieMotionHumanFrame.prepareAt(context, { target: input.target });
  const delay: number = input?.delay ?? 0;
  // Each collider's frame in the part's frame at the closing instant and its
  // shape's bounds reader: the same at every second.
  const relatives: readonly (IAutoMovieRigidTransform | undefined)[] =
    colliders.map(
      (
        c: IAutoMovieCurlChainUntilContact.ICollider,
      ): IAutoMovieRigidTransform | undefined =>
        closing === undefined
          ? undefined
          : AutoMovieEngineRigidTransform.prepareRelative(closing)(c.frame),
    );
  const bounded: readonly ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds
  >[] = colliders.map(
    (
      c: IAutoMovieCurlChainUntilContact.ICollider,
    ): ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds> =>
      AutoMovieEnginePhysics.preparePhysicalShapeBounds(c.shape),
  );
  // The hand where the reach puts it and the part where it is at a second.
  interface IKnot {
    time: number;
    hand: IAutoMovieMotionHumanHand.IWrist;
    part: readonly IAutoMovieCurlChainUntilContact.ICollider[];
    // The hand's clearance from the part at this knot, its phalanx and shape
    // pairs prepared once for every shape of the hand tried there; none where
    // no collider is within reach.
    against:
      | ReturnType<ReturnType<typeof prepareHumanGripClearance>>
      | undefined;
  }
  function knot(t: number): IKnot {
    // The limb track's goal lives in its input's frame, read as the
    // evaluator reads it: lagged by the input's delay.
    const base: IAutoMovieRigidTransform =
      held === undefined ? IDENTITY : held(t - delay);
    const point: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(
      base,
    )(position(t));
    const frame: IAutoMovieRigidTransform | undefined = reader?.frame(
      context.offset + t,
    );
    const moved: readonly IAutoMovieCurlChainUntilContact.ICollider[] =
      frame === undefined || closing === undefined
        ? colliders
        : colliders.map(
            (
              c: IAutoMovieCurlChainUntilContact.ICollider,
              i: number,
            ): IAutoMovieCurlChainUntilContact.ICollider => ({
              ...c,
              frame: AutoMovieEngineRigidTransform.prepareCompose(frame)(
                relatives[i]!,
              ),
            }),
          );
    // No digit reaches past the hand's length from the wrist: a collider
    // whose bounds lie farther cannot meet one.
    const part: readonly IAutoMovieCurlChainUntilContact.ICollider[] =
      moved.filter(
        (c: IAutoMovieCurlChainUntilContact.ICollider, i: number): boolean => {
          const box: IAutoMoviePhysicalShapeBounds.IResult = bounded[i]!(
            c.frame,
          );
          return (
            Math.hypot(
              Math.max(0, box.min.x - point.x, point.x - box.max.x),
              Math.max(0, box.min.y - point.y, point.y - box.max.y),
              Math.max(0, box.min.z - point.z, point.z - box.max.z),
            ) <= most
          );
        },
      );
    return {
      time: t,
      hand: {
        point,
        rotation: AutoMovieEngineQuaternion.multiply(
          base.rotation,
          rotation(t),
        ),
      },
      part,
      against: part.length === 0 ? undefined : clearing(part),
    };
  }
  const floor: number = -HUMAN_GRIP_CANDIDATES_CONTACT;
  function clear(
    joints: IAutoMovieMotionHumanPosture["joints"],
    at: IKnot,
  ): boolean {
    return (
      at.against === undefined || at.against(joints, at.hand, floor) >= floor
    );
  }
  // The ratio in [0, 1] where a test monotone in it turns, to
  // `CLEAR_HALVINGS`: the last ratio it admits.
  function turn(admits: (ratio: number) => boolean): number {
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
    (_: unknown, i: number): number =>
      start + ((end - start) * i) / CLEAR_SPANS,
  );
  const coarse: IKnot[] = times.map(knot);

  // Open the least toward flat that clears the part on every knot before the
  // closing instant: the more open the clearer, so the last ratio that does
  // not clear, bisected from the aperture's shape (0) to flat (1).
  const opening: (
    weight: number,
  ) => IAutoMovieMotionHumanPosture["joints"] =
    prepareHumanShapeBlend(open, HumanHandShape(side, "flat"));
  const approaching: readonly IKnot[] = coarse.slice(0, -1);
  function clears(ratio: number): boolean {
    const shape: IAutoMovieMotionHumanPosture["joints"] = opening(ratio);
    return approaching.every((at: IKnot): boolean => clear(shape, at));
  }
  const spread: number = clears(0)
    ? 0
    : clears(1)
      ? Math.min(
          1,
          turn((ratio: number): boolean => !clears(ratio)) +
            2 ** -CLEAR_HALVINGS,
        )
      : 1;
  const opened: IAutoMovieMotionHumanPosture["joints"] = opening(spread);
  const closure: (
    weight: number,
  ) => IAutoMovieMotionHumanPosture["joints"] =
    prepareHumanShapeBlend(opened, closed);
  function limit(at: IKnot): IBound {
    return {
      time: at.time,
      ratio:
        at.time >= end
          ? 1
          : turn((ratio: number): boolean => clear(closure(ratio), at)),
    };
  }

  // The closure bound on the knots, a middle added wherever the bound
  // interpolated there misses the exact one by more than `CLEAR_SHARE`.
  function refine(a: IBound, b: IBound, depth: number): IBound[] {
    if (depth >= CLEAR_DEPTH) return [b];
    const middle: IBound = limit(knot((a.time + b.time) / 2));
    return Math.abs(middle.ratio - (a.ratio + b.ratio) / 2) > CLEAR_SHARE
      ? [...refine(a, middle, depth + 1), ...refine(middle, b, depth + 1)]
      : [b];
  }
  const limits: IBound[] = coarse.map(limit);
  const knots: IBound[] = limits.flatMap((b: IBound, i: number): IBound[] =>
    i === 0 ? [b] : refine(limits[i - 1]!, b, 0),
  );
  // The bound only rises, so no digit opens again on its way to the closure.
  const bound: number[] = knots.map((k: IBound): number => k.ratio);
  for (let i: number = bound.length - 2; i >= 0; --i)
    bound[i] = Math.min(bound[i]!, bound[i + 1]!);
  return knots.map(
    (k: IBound, i: number): IDigitKey => ({
      time: k.time,
      joints: closure(
        Math.min(bound[i]!, share((k.time - start) / (end - start))),
      ),
    }),
  );
}

/** The most the closure may have run at a second and stay clear of the part. */
interface IBound {
  time: number;
  ratio: number;
}

/**
 * The reaching arm's limb track in a prepared reach, whose wrist and hand
 * rotation the preshape clears the part along.
 */
function armTrack(
  reach: IAutoMovieMotionHumanPreparedPart,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPreparedLimb {
  const arm: "leftArm" | "rightArm" = side === "left" ? "leftArm" : "rightArm";
  const limb: IAutoMovieMotionHumanPreparedTrack | undefined = reach.tracks.find(
    (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
      track.type === "limb" && track.limb === arm,
  );
  if (limb?.type !== "limb")
    throw new Error(
      `the ${side} arm's reach prepared no limb track to clear its grasp along; fix: reach the grasp with the gripping arm`,
    );
  return limb;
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
 * articulates by the mechanism's kind (`operateDrive.preparePart`); none otherwise.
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
    operateDrive.preparePart(
      context,
      { kind: "prop", subject: target.entity, point: target.site },
      0,
      mechanismOf(props.mechanism.type).kind,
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

/**
 * A mechanism: the operate kind whose articulations it moves and the default
 * of its drive's length.
 */
interface IMechanismRow {
  kind: Exclude<IAutoMovieMotionHumanOperate.IMechanism["kind"], "insert">;
  duration: IAutoMovieMotionHumanDefault.Key;
}

const MECHANISMS: Readonly<
  Record<IAutoMovieMotionHumanGrip.IMechanism["type"], IMechanismRow>
> = {
  press: { kind: "button", duration: "drive.press" },
  turn: { kind: "knob", duration: "drive.turn" },
  slide: { kind: "slider", duration: "drive.slide" },
  swing: { kind: "hinge", duration: "drive.swing" },
};

/** The row of an authored mechanism. */
function mechanismOf(
  type: IAutoMovieMotionHumanGrip.IMechanism["type"],
): IMechanismRow {
  return MECHANISMS[type];
}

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

/** The largest move of a held prop that leaves it still, metres. */
const STILL_PLACE: number = 1e-9;

/** The largest turn of a held prop that leaves it still, degrees. */
const STILL_TURN: number = 1e-7;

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

/**
 * A value prepared once; what its preparation refuses is refused by each read.
 */
function prepareHeld<Value>(prepare: () => Value): () => Value {
  try {
    const value: Value = prepare();
    return (): Value => value;
  } catch (refusal: unknown) {
    return (): never => {
      throw refusal;
    };
  }
}

/** A numeric default's value for this occurrence and its use. */
function defaulted(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
): IAutoMovieMotionHumanDefault.INumbered {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key });
  return {
    value: typeof valued.value === "number" ? valued.value : 0,
    use: valued.use,
  };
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
