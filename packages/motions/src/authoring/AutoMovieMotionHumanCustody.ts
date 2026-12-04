import {
  AutoMovieEngineAir,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGeometry,
  AutoMovieEngineGravity,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieBallisticSolution,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyJuggled,
  IAutoMovieMotionHumanCustodyPaced,
  IAutoMovieMotionHumanCustodyPushed,
  IAutoMovieMotionHumanCustodyRegripPass,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieMotionHumanPutDownPlacement,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPropLaunch,
  IAutoMovieMotionPropLaunchAimAngle,
  IAutoMoviePhysicalShapeSphere,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanCustodyReboundBall } from "../internal/prop-custody/IHumanCustodyReboundBall";
import { aimHumanCustodyAngle } from "../internal/prop-custody/aimHumanCustodyAngle";
import { humanCustodyDemands } from "../internal/prop-custody/humanCustodyDemands";
import { humanCustodyFrame } from "../internal/prop-custody/humanCustodyFrame";
import { humanCustodyGrip } from "../internal/prop-custody/humanCustodyGrip";
import { humanCustodyPlacement } from "../internal/prop-custody/humanCustodyPlacement";
import { humanHeldHold } from "../internal/held-prop/humanHeldHold";
import { measureCustodyPush } from "../internal/prop-custody/measureCustodyPush";
import { motionHumanHeld } from "../compose/internal/motionHumanHeld";
import { prepareBallisticElevation } from "../internal/prop-flight/prepareBallisticElevation";
import { prepareHumanCustodyPlaced } from "../internal/prop-custody/prepareHumanCustodyPlaced";
import { prepareHumanCustodyRebound } from "../internal/prop-custody/prepareHumanCustodyRebound";
import { prepareHumanCustodyReboundBall } from "../internal/prop-custody/prepareHumanCustodyReboundBall";
import { prepareHumanHeldPoint } from "../internal/held-prop/prepareHumanHeldPoint";
import { joinHumanParts } from "../internal/part-composition/joinHumanParts";
import { planHumanAction } from "../internal/action-preparation/planHumanAction";
import { prepareHumanLevelTrack } from "../internal/prepared-tracks/prepareHumanLevelTrack";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { prepareHumanPlan } from "../internal/action-preparation/prepareHumanPlan";
import { preparePutDownPlan } from "../internal/put-down/preparePutDownPlan";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../internal/body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanAuthoring } from "./AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "./AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand } from "./AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanHandFrame } from "./AutoMovieMotionHumanHandFrame";
import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { admitCustodyRest } from "../internal/prop-custody/admitCustodyRest";
import { custodySiteExtent } from "../internal/prop-custody/custodySiteExtent";
import { handoverContact } from "../internal/partner-exchange/handoverContact";
import { measureCustodyJuggle } from "../internal/prop-custody/measureCustodyJuggle";
import { measureCustodyPace } from "../internal/prop-custody/measureCustodyPace";
import { planSelectiveSetDown } from "./internal/planSelectiveSetDown";
import { portableHumanPropSphere } from "../internal/prop-contact/portableHumanPropSphere";
import { prepareCustodyAxialTurn } from "../internal/prepared-tracks/prepareCustodyAxialTurn";
import { prepareCustodyBend } from "./internal/prepareCustodyBend";
import { prepareCustodyCradle } from "./internal/prepareCustodyCradle";
import { prepareCustodyJuggle } from "./internal/prepareCustodyJuggle";
import { prepareCustodyOffer } from "../internal/prop-custody/prepareCustodyOffer";
import { prepareCustodyPush } from "../internal/prepared-tracks/prepareCustodyPush";
import { prepareCustodyShare } from "../internal/prepared-tracks/prepareCustodyShare";
import { prepareCustodyStrikeRebound } from "../internal/prop-custody/prepareCustodyStrikeRebound";
import { prepareCustodyToss } from "../internal/prop-custody/prepareCustodyToss";
import { prepareFixedHeldPropRegrip } from "./internal/prepareFixedHeldPropRegrip";
import { prepareHumanBeneath } from "../internal/reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "./internal/prepareHumanFrame";
import { prepareHumanWristAttachment } from "../internal/object-grips/prepareHumanWristAttachment";

/**
 * Who holds a prop and where it goes next: carried, set to rest, worn, mounted
 * on another prop, handed to a partner, moved along a path with two hands, or
 * launched into flight.
 *
 * A prop a hand grips is rigid in that hand from the instant the grip closed:
 * its world pose is the hand's displayed grip frame (the grip socket's point
 * with the hand bone's rotation) times the stored offset, at every second,
 * whatever moves the body. A hand that holds a prop keeps its digit channels
 * for the hold, so another command's claim on that hand inside the window is
 * refused. A hold that outlasts the action continues into the next one until a
 * custody command ends it.
 *
 * To take a prop up, use `AutoMovieMotionHumanGrip.on` with `take`; Custody
 * starts from a prop a hand already holds. To touch or press a prop without
 * holding it, use `AutoMovieMotionHumanReach.arm` or
 * `AutoMovieMotionHumanHand.press`.
 *
 * Source: the held-object rule of the motion laws (a prop rides its grip with
 * the offset stored at closure; custody passes without a gap or an overlap).
 */
export namespace AutoMovieMotionHumanCustody {
  /**
   * Carry a held grip site's entered attitude to new palm orientations.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The named grip site and entered palm supply a fixed relative orientation.
   * @evidence contracts/development/implementation.md#principled-implementation The palm uses the normalized surface basis from its forward and normal.
   * @evidence contracts/development/implementation.md#efficient-algorithms Preparation reads the entered hand and grip once.
   */
  export function preparePalmGrip(
    context: IAutoMovieMotionHumanActionContext,
    prop: string,
    site: string,
    side: AutoMovieHumanSide,
  ): (palm: IAutoMovieQuaternion) => IAutoMovieQuaternion {
    const hand: IAutoMovieMotionHumanHand.IFrame = AutoMovieMotionHumanHandFrame.prepareOfPose(
      context.body,
      side,
      "palm",
    )(context.entry.pose);
    const axes: ReturnType<typeof AutoMovieEngineGeometry.normalizeSurfaceFrame> =
      AutoMovieEngineGeometry.normalizeSurfaceFrame({
        origin: hand.point,
        forward: hand.forward,
        normal: hand.normal,
      });
    const palm: IAutoMovieQuaternion = AutoMovieEngineMath.quaternionFromBasis(
      axes.y,
      axes.normal,
      axes.x,
    );
    const grip: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "site", entity: prop, site },
    })(0);
    const relative: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(palm),
      grip.rotation,
    );
    return (rotation: IAutoMovieQuaternion): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.multiply(rotation, relative);
  }

  /**
   * Read the local strike direction of a nominal ball release at fixed speed.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The world target must be ahead of the nominal release at the supplied positive speed in metres per second.
   * @evidence contracts/development/implementation.md#principled-implementation The forward projection admits a target ahead.
   * @evidence contracts/development/implementation.md#efficient-algorithms One nominal solution supplies the strike direction.
   */
  export function wristLaunchDirection(
    frame: IAutoMovieMotionHumanCustody.IWristReleaseFrame,
    target: IAutoMovieVector3,
    speed: number,
  ): IAutoMovieVector3 {
    const { release, centre, forward }: IAutoMovieMotionHumanCustody.IWristReleaseFrame = frame;
    const ahead: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(target, centre),
      forward,
    );
    const aim: IAutoMovieBallisticSolution | null = ahead > 0
      ? AutoMovieEngineAir.prepareSolveBallisticLaunch(centre, speed)(target)
      : null;
    if (aim === null)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "target",
        value: target,
        reason: ahead > 0
          ? "the ball cannot reach this point at the stated speed"
          : "the aim point must lie ahead of the release",
        fix: "aim at a closer point ahead of the thrower, or raise the release speed",
      });
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(release.rotation),
      AutoMovieEngineVector3.normalize(aim.velocity),
    );
  }

  /**
   * Bind the frames that a wrist-fitted in-hand move uses during custody.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The supplied pose provides the wrist bone and the grip socket.
   * @evidence contracts/development/implementation.md#principled-implementation To map a wrist-space displacement to the grip socket, compose the inverse wrist-to-socket frame before the displacement and the original wrist-to-socket frame after it.
   * @evidence contracts/development/implementation.md#efficient-algorithms The body supplies the two requested bone slots once.
   */
  export function prepareWristAttachment(
    body: IAutoMovieMotionHumanActionContext["body"],
    side: AutoMovieHumanSide,
  ): (pose: IAutoMoviePose) => IAutoMovieMotionHumanCustody.IWristAttachment {
    const wrist: AutoMovieHumanoidBone = `${side}Hand`;
    const socket = body.surfaces.sockets[side === "left"
      ? "gripLeft"
      : "gripRight"];
    const bones: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
      wrist,
      socket.bone,
    ]);
    const attach: ReturnType<typeof prepareHumanWristAttachment> =
      prepareHumanWristAttachment(body, side);
    return (pose: IAutoMoviePose): IAutoMovieMotionHumanCustody.IWristAttachment =>
      attach(bones(pose));
  }

  /**
   * Read a single portable rigid sphere, optionally with a centred grip and no drag.
   *
   * @evidence contracts/development/common.md#meaningful-documentation An available shape is the single collider of a rigid portable prop.
   * @evidence contracts/development/implementation.md#principled-implementation The portability check accepts one spherical collider on a movable prop.
   * @evidence contracts/development/implementation.md#efficient-algorithms The sphere check is constant work.
   */
  export function rigidSphere(
    prop: IAutoMovieMotionHumanProp,
    centreSite?: string,
  ): IAutoMoviePhysicalShapeSphere | undefined {
    const sphere: IAutoMoviePhysicalShapeSphere | undefined =
      portableHumanPropSphere(prop);
    if (sphere === undefined || prop.soft !== undefined) return undefined;
    if (centreSite === undefined) return sphere;
    const centre: IAutoMovieTransform["translation"] | undefined =
      prop.affordances?.find(({ id }) => id === centreSite)?.frame.translation;
    return prop.body?.drag === undefined &&
      centre !== undefined &&
      centre.x === sphere.transform.position.x &&
      centre.y === sphere.transform.position.y &&
      centre.z === sphere.transform.position.z
      ? sphere
      : undefined;
  }

  /**
   * Lay a prop's release at a wrist landmark, retaining its held attitude.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The landmark uses arm lengths in the actor's entry heading.
   * @evidence contracts/development/implementation.md#principled-implementation Translating the prop's frame by the displacement from the displayed wrist to the landmark preserves the entered grip.
   * @evidence contracts/development/implementation.md#efficient-algorithms The entered path resolves a pair of bones once.
   */
  export function wristRelease(
    context: IAutoMovieMotionHumanActionContext,
    { prop, side, landmark, point, time }: IAutoMovieMotionHumanCustody.IWristRelease,
  ): IAutoMovieMotionHumanCustody.IWristReleaseFrame {
    const shoulder: AutoMovieHumanoidBone = `${side}UpperArm`;
    const hand: AutoMovieHumanoidBone = `${side}Hand`;
    const local: IAutoMovieVector3 = AutoMovieMotionHumanFrame.armOffset(
      context,
      side,
      landmark,
    );
    let release: IAutoMovieRigidTransform;
    let forward: IAutoMovieVector3;
    if (time === undefined) {
      const bones: IAutoMovieResolvedBones = context.body.poseResolution
        .prepareBones([shoulder, hand])
        .map(context.entry.pose);
      const heading: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
        x: 0,
        y: 1,
        z: 0,
      })(context.entry.posture.yaw);
      const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        bones[AutoMovieEngineBoneIndex[shoulder]]!.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(heading, local),
      );
      release = translatedGrip(
        context.prop(prop).frame(context.offset),
        bones[AutoMovieEngineBoneIndex[hand]]!.worldPosition,
        wrist,
      );
      forward = AutoMovieEngineQuaternion.rotateVector(heading, { x: 0, y: 0, z: 1 });
    } else {
      const before: ReturnType<typeof prepareHumanBeneath> = prepareHumanBeneath(
        context,
      );
      const shoulderFrame: IAutoMovieRigidTransform = prepareHumanFrame(context, {
        type: "link",
        link: shoulder,
      })(before).at(time);
      const handFrame: IAutoMovieRigidTransform = prepareHumanFrame(context, {
        type: "link",
        link: hand,
      })(before).at(time);
      const held: IAutoMovieRigidTransform = prepareHumanFrame(context, {
        type: "held",
        prop,
      })(before).at(time);
      const floor: IAutoMovieMotionHumanFrame.IFloor = AutoMovieMotionHumanFrame.floor(
        shoulderFrame.position,
        context.entry.posture.yaw,
      );
      release = translatedGrip(held, handFrame.position, floor.point(local));
      forward = floor.forward;
    }
    return {
      release,
      centre: AutoMovieEngineRigidTransform.preparePoint(release)(point),
      forward,
    };
  }

  /**
   * Prepare a drag-free velocity reader for a prescribed launch elevation.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The elevation is in degrees above horizontal, and the reader takes world positions in metres.
   * @evidence contracts/development/implementation.md#principled-implementation The original throw range equation solves horizontal travel and vertical rise for speed at a prescribed elevation.
   * @evidence contracts/development/implementation.md#efficient-algorithms Preparation binds the trigonometric terms once per elevation.
   */
  export function prepareElevationAim(
    elevation: number,
  ): (origin: IAutoMovieVector3, target: IAutoMovieVector3) => IAutoMovieVector3 | undefined {
    return prepareBallisticElevation(elevation);
  }

  /**
   * Prepare a held prop's placement and release at its requested destination.
   *
   * Uses the admitted arm transport, grip offset, support recourse and release
   * path. A mount or wear takes custody at placement. A carrier keeps every
   * channel except the working arm and hand.
   *
   * @param context The occurrence, including the held prop and destination.
   * @returns The placement's phases and prepared parts.
   * @throws {AutoMovieMotionHumanRefusal} When the destination or approach
   *   cannot be reached.
   */
  export function preparePutDown(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
  ): IAutoMovieMotionHumanAuthoring.IPrepare {
    const action: IAutoMovieMotionHumanActionPlan = preparePutDownPlan(context);
    const motion = planHumanAction(action, context);
    const side: AutoMovieHumanSide = context.params.hand ?? "right";
    return {
      phases: AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "placement", length: motion.end, fixed: true, event: false },
        ],
      }),
      base: prepareHumanPlan(
        motion,
        context.carrier === undefined
          ? undefined
          : {
              name: "placement",
              channels: [`${side}Arm`, `${side}Hand`],
              start: 0,
              end: motion.end,
            },
      ),
      parts: [],
      decisive: "placed",
    };
  }

  /**
   * Prepare a selected item's placement while the same hand retains a second item.
   *
   * The hand acquires and stores the retained item against the palm, then
   * pinches the selected item and places it flush on the receiving face.
   * Settlement mounts the selected item and the retained item stays in hand.
   * Compose the returned phases and base with the action's authoring data.
   *
   * @throws {AutoMovieMotionHumanRefusal} If the grips, tabletop or displayed
   *   transport cannot keep purchase and clearance.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The working hand acquires both named loose items and keeps one in its palm while placing and releasing the other.
   * @evidence contracts/development/implementation.md#principled-implementation The plan transitions from the retained item's pinch to the palm grip, then from the selected item's pinch to tabletop support.
   * @evidence contracts/development/implementation.md#efficient-algorithms The command screens the box turns and fits the selected posture paths before sampling.
   */
  export function prepareSelectivePlacement(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ISelectivePlacement,
  ): Pick<IAutoMovieMotionHumanAuthoring.IPrepare, "phases" | "base"> {
    const motion: ReturnType<typeof planHumanAction> = planHumanAction(
      planSelectiveSetDown(context, props),
      context,
    );
    const phases: IAutoMovieMotionHumanPhases<string> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "setDown", length: motion.end, fixed: true, event: false },
        ],
      });
    return {
      phases: { ...phases, events: (): IAutoMovieMotionEvent[] => [] },
      base: prepareHumanPlan(motion),
    };
  }

  /**
   * Cradle a carried body in an elbow's crook with an optional rocking sway.
   *
   * The nape or crook site settles into the designated elbow at `time`.
   * The other palm steadies the bundle. A given sway rocks the hold at
   * `sway.period` seconds per cycle.
   *
   * Modeled on three.js `Object3D.attach`, which keeps the held body in the crook's frame.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, instant, prop, crook and sway.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `prop`) for a prop
   *   without a crook site: give it one.
   */
  export function cradle<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ICradle<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareCustodyCradle(context, props);
  }

  /**
   * Send a loose prop from its displayed frame at the impact instant.
   *
   * The meeting itself is the caller's `AutoMovieMotionHumanReach.strike` or
   * `leg`. The part launches the prop and publishes the impact event if the
   * phases did not already publish it. It takes no hold or support. Use
   * `toss` for a held prop.
   *
   * Modeled on an impulse at a contact point (Bullet `btRigidBody::applyImpulse`).
   *
   * A velocity aim sets the initial velocity. Target and angle aims use
   * drag-free flight under standard gravity. Skill and seed change nothing.
   *
   * @param context The occurrence's context.
   * @param props The phases, prop, effector, instant and aim.
   * @returns The part.
   * For a deflection, prepare the meeting beneath this part so the effector's
   * outward normal is read on its displayed impact pose.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `prop` for a fixed,
   *   held, worn or mounted prop, `parameter` on `aim.seconds` for a target
   *   flight time that is not positive, `affordance` on `aim` for a target or
   *   angle aim with drag, or `reach` on `aim.elevation` when no launch at the
   *   requested angle reaches the target. A deflection requires restitution
   *   and an incoming flight moving into the effector at impact.
   */
  export function strike<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IStrike<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { aim }: IAutoMovieMotionHumanCustody.IStrike<Instant> = props;
    if (aim.type !== "deflect") admitTargetFlight(aim);
    const time: number = props.phases.time(props.time);
    const filmTime: number = context.offset + time;
    const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
    const prop: IAutoMovieMotionHumanProp = reader.prop;
    const held: boolean = reader.holderAt === undefined
      ? prop.held !== undefined ||
        context.entry.holds.left === props.prop ||
        context.entry.holds.right === props.prop
      : reader.holderAt(filmTime) !== undefined;
    if (
      prop.fixed === true ||
      held ||
      (reader.wearerAt === undefined ? prop.worn : reader.wearerAt(filmTime)) !==
        undefined ||
      (reader.mountAt === undefined ? prop.mounted : reader.mountAt(filmTime)) !==
        undefined
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: props.prop,
        reason: `${props.prop} is fixed or carried at the impact`,
        fix: "strike a loose prop",
      });
    if (prop.body?.drag !== undefined && aim.type !== "velocity" && aim.type !== "deflect")
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "aim",
        value: aim.type,
        reason: "a target or angle strike needs a drag-free prop",
        fix: "give the strike's initial velocity",
      });
    const sphere: IAutoMovieMotionPropLaunch.ISphere | undefined = sphered(
      prop,
    );
    const rebound: ReturnType<typeof prepareCustodyStrikeRebound> | undefined =
      aim.type === "deflect"
        ? prepareCustodyStrikeRebound(
            context,
            reader,
            props.effector,
            aim,
            time,
          )
        : undefined;
    const frame: IAutoMovieRigidTransform = rebound?.frame ?? reader.frame(filmTime);
    const velocity: IAutoMovieVector3 = aim.type === "deflect"
      ? rebound!.velocity
      : prepareAimed(
        context, aim,
      )(time, launchAimPoint(frame, sphere, aim.type)).velocity;
    return prepareHumanPart({
      events: props.phases.events().some((event) => event.name === props.time)
        ? []
        : [{ name: props.time, time }],
      launches: [
        {
          prop: props.prop,
          time,
          point: frame.position,
          rotation: frame.rotation,
          velocity,
          ...(sphere === undefined ? {} : { sphere }),
        },
      ],
    });
  }

  /**
   * Bend a held, hinged pole between a tip planted on a target and the top
   * hand's grip, as a vaulting pole bends.
   *
   * Over the window the tip stays on `plant` and the pole runs through the top
   * hand, straight above it. Between them it takes the pinned elastica whose
   * chord is the tip-to-grip distance (Timoshenko and Gere 1961, section 2.7).
   * Each hinge turns by the curvature integrated over its dual domain (Bergou
   * et al. 2008, Discrete Elastic Rods, section 4.1).
   *
   * The part drives the hinges and keeps the prop's articulated tip planted
   * relative to the displayed top grip.
   *
   * Modeled on Discrete Elastic Rods (Bergou et al. 2008), as their reference implementation turns each hinge.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, prop, plant, top hand and window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `prop`) for a prop
   *   with no hinges: give it a hinged rig; `reach` (axis `plant`) when the
   *   chord exceeds the pole's length: plant nearer.
   */
  export function bend<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IBendPole<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareCustodyBend(context, props);
  }

  /**
   * Take a prop from a partner who does not give it: the taker's grip closes at
   * `at` and the holder's hand opens at the same instant, so the prop has one
   * owner throughout.
   *
   * The partner's side is `cede`. Result: a part with the taker's grip and a
   * hold from `at`; an event `taken` at `at`.
   *
   * Modeled on three.js `Object3D.attach`, re-parenting the prop to the taker's hand at one instant.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, prop, partner, hand, grip and instant.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `participant` (axis `from`) for a
   *   partner that does not hold the prop at `at`: seize it while held;
   *   `affordance` (axis `hand`) for a hand already holding: free it. The
   *   receiving grip needs a reachable prop affordance.
   */
  export function seize<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ISeize<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const time: number = props.phases.time(props.time);
    const film: number = context.offset + time;
    const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
    const holder: string | undefined = reader.holderAt === undefined
      ? reader.prop.held?.subject
      : reader.holderAt(film)?.subject;
    if (holder !== props.from || props.from === context.subject)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "from",
        value: props.from,
        reason: `${props.from} does not hold "${props.prop}" at ${film} s`,
        fix: "place the transfer while that partner holds the prop",
      });
    if (context.entry.holds[props.hand] !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "hand",
        value: props.hand,
        reason: `the ${props.hand} hand already holds ${context.entry.holds[props.hand]}`,
        fix: "free the taking hand before the transfer",
      });
    const sites: readonly IAutoMovieAffordance[] = reader.prop.affordances ?? [];
    const from: string | undefined = reader.prop.held?.subject === props.from
      ? reader.prop.held.site
      : undefined;
    const site: IAutoMovieAffordance | undefined = sites.find(
      (site: IAutoMovieAffordance): boolean =>
        site.id !== from && (props.grip === undefined ? site.grip !== undefined : site.grip === props.grip),
    ) ?? sites.find(
      (site: IAutoMovieAffordance): boolean => site.grip !== undefined,
    ) ?? sites[0];
    if (site === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: props.prop,
        reason: "the prop has no taking site",
        fix: "declare a grip site on the prop",
      });
    return joinHumanParts([
      AutoMovieMotionHumanGrip.on(context, {
        phases: props.phases,
        target: { type: "site", entity: props.prop, site: site.id },
        side: props.hand,
        time: props.time,
        take: true,
        ...(props.grip === undefined ? {} : { grip: props.grip }),
      }),
      prepareHumanPart({
        events: transferEvent(props.phases.events(), "taken", time),
      }),
    ]);
  }

  /**
   * Let a partner take a held prop: the holding hand opens at the instant the
   * partner's `seize` closes, read from the partner's placed plan.
   *
   * Result: a part releasing the hold at `at`; an event `released` at `at`.
   *
   * Modeled on three.js `Object3D.attach`, the prop leaving the holder's hand as the taker's closes.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, prop, partner and instant.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `prop`) when no
   *   hand holds the prop: hold it first; `participant` (axis `to`) for a
   *   partner whose plan seizes nothing then: place its `seize` earlier.
   */
  export function cede<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ICede<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const time: number = props.phases.time(props.time);
    const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
    const film: number = context.offset + time;
    const placed: IAutoMovieMotionHumanPropReader.IHolder | undefined =
      reader.holderAt?.(film);
    const side: AutoMovieHumanSide | undefined = placed?.subject === context.subject
      ? placed.side
      : context.entry.holds.left === props.prop
        ? "left"
        : context.entry.holds.right === props.prop
          ? "right"
          : undefined;
    if (side === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: props.prop,
        reason: "neither hand holds the prop to release",
        fix: "enter the transfer holding the prop",
      });
    if (
      props.to === context.subject ||
      reader.gripClosesAt?.(props.to, film) !== true
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "to",
        value: props.to,
        reason: `${props.to} has no placed grip closing on "${props.prop}" at ${film} s`,
        fix: "place the partner's take first and match its closure second",
      });
    return joinHumanParts([
      AutoMovieMotionHumanHand.shape(context, {
        phases: props.phases,
        side,
        shape: "relaxed",
        start: props.time,
      }),
      prepareHumanPart({
        contacts: [
          humanCustodyGrip(side, props.prop, 0, time / props.phases.end, true),
        ],
        events: transferEvent(props.phases.events(), "released", time),
      }),
    ]);
  }

  /**
   * Measure a prop's solid extent below a site's local XZ plane, in metres.
   *
   * The depth follows the site's local `-Y` axis. An empty prop or one
   * whose solids lie entirely on the positive side returns zero.
   *
   * @param context The occurrence's context.
   * @param props The prop and its site.
   * @returns The nonnegative depth in metres.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `site` when the prop
   *   lacks the named site.
   */
  export function depth(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IDepth,
  ): number {
    const model: IAutoMovieMotionHumanProp = context.prop(props.prop).prop;
    const affordances: readonly IAutoMovieAffordance[] =
      model.affordances ?? [];
    const site: IAutoMovieTransform | undefined = affordances.find(
      (affordance: IAutoMovieAffordance): boolean =>
        affordance.id === props.site,
    )?.frame;
    if (site === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "site",
        value: props.site,
        feasible: {
          kind: "alternatives",
          values: affordances.map(
            (affordance: IAutoMovieAffordance): string => affordance.id,
          ),
        },
        reason: `prop "${props.prop}" declares no site "${props.site}"`,
        fix: "name a site the prop declares",
      });
    return custodySiteExtent(model, site, "below");
  }

  /**
   * Keep several hands on one rigid prop as it follows an authored course.
   *
   * Give every performer the same path, aligned phase seconds and ordered
   * holders. Name each holder's subject explicitly when several people share
   * the prop. The first holder's performer publishes the one prop track. Each
   * act fits its own arms at the path and grip keys on the base supplied
   * beneath it. Place the publishing act before the other holders' acts.
   *
   * Path keys are stops joined at minimum jerk. Use a fixed world frame, a
   * stationary fixture or independent roots of placed performers.
   * `orientation: "upright"` aligns the prop's +Y to world up at every key,
   * keeping the position and applying the least rotation. The course holds
   * its first and last poses outside the keys through the grip windows.
   *
   * A hand with no `start` enters already holding its site. Give `start`
   * for a new grip and use a preceding reach if the hand must approach it.
   * Each hand keeps its own rigid offset and closed fingers through its grip
   * window. Each grip with no `end` publishes a continuing hold. The part
   * publishes contacts and slot claims, with no events. Skill and seed have
   * no effect.
   *
   * Follows Blender's Child Of fixed relative transform and Unreal Control
   * Rig's multi-effector setup, with the prop frame driving the hands.
   *
   * @param context The occurrence's context.
   * @param props The prop, its holders, its path and the path's frame.
   * @returns The acting performer's part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` for an empty or unordered
   *   path, an implicit subject in a multi-person list, a backwards or
   *   overlapping same-hand window, a gap in custody along the path, or a
   *   jump from the held entry pose. `participant` when this performer has no
   *   hand in the list. `affordance` for an unavailable prop, site or hand.
   *   `reach` when a hand cannot meet a grip key on its base.
   * A requested reach recourse adjusts the common base only when every grip
   * still admits its keys on that base.
   */
  export function share<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IShare<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareCustodyShare(context, props);
  }

  /**
   * Reads how far the trunk leans as a load is pushed, pulled or dragged by its
   * handles, as measured of people.
   *
   * Use it to pose a haul whose load is only known by its level. Where the
   * resistance is known in newtons, use `measurePush`, which balances it.
   *
   * The angles are Lett and McGill's (2006, Ergonomics 49:895, figure 9): the
   * peak torso angle relative to the hips of nine men against a cable stack at
   * three loads, the handle at the waist and at the shoulder, each the mean of
   * the two groups weighted by their sizes. A handle between the two takes the
   * angle in proportion, and one beyond keeps the nearer one's. A drag leans
   * as a push does, the hands' force pointing the way the body walks.
   *
   * Skill and seed change nothing. No refusal.
   *
   * @param measure The performer's measure, whose waist and shoulder the
   *   handles' height is read against.
   * @param props The way, the load's level and the handles' height.
   * @returns The trunk's incline from the vertical, degrees, positive forward.
   */
  export function haulLean(
    measure: Pick<IAutoMovieBodyMeasure, "waistHeight" | "shoulderHeight">,
    props: IAutoMovieMotionHumanCustody.IHaulLean,
  ): number {
    const pulled: boolean = props.way === "pull";
    const { waist, shoulder }: IHaulAngles = (
      pulled ? PULL_ANGLES : PUSH_ANGLES
    )[props.load];
    const share: number = AutoMovieEngineMath.clamp(
      (props.height - measure.waistHeight) /
        (measure.shoulderHeight - measure.waistHeight),
      0,
      1,
    );
    const angle: number = waist + (shoulder - waist) * share;
    return pulled ? -angle : angle;
  }

  /**
   * Prepare a carrier's course, its handle grips and the lean against it.
   *
   * Use over a walking base and size its pace with `measurePush`. Bring the
   * hands to the handles by `start`. Contact lasts to `release` or the act's end;
   * omitting `release` keeps the carrier with the first hand after the act.
   * Give ascending pose keys inside `start` to `end`, in `frame` or the world,
   * starting at the carrier's entry placement. A fixed prop's root can frame
   * those keys when the prop is proven stationary through the carrier's stop.
   * Without keys the course uses the carrier's entry offset on the base root.
   * The arms read the carrier's live root and the lean runs during travel.
   *
   * @param context The occurrence with its base prepared beneath the push.
   * @param props The carrier, its handles, the travel window and resistance.
   * @returns The carrier root track, arm and trunk tracks, and grip contacts.
   * @throws {AutoMovieMotionHumanRefusal} For the same effort failures as
   *   `measurePush`, reversed windows, unordered keys, or an unreachable grip.
   *   Wheel steering and roll need wheel geometry, as in Jolt
   *   `7f019b7` (`Jolt/Physics/Vehicle/WheeledVehicleController.cpp`).
   */
  export function push<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IPush<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareCustodyPush(context, props);
  }

  /**
   * Estimate handle force, trunk lean and walking speed on level ground.
   *
   * Force is stated or is the resistance coefficient times the loaded
   * carrier's weight. The estimate balances the moment at mean grip height
   * with equal force per hand and an effective body rise of one hip height.
   * Lean is in degrees, forward for a push and backward for a pull. Speed is
   * an upper staging pace in m/s, capped by the slow gait and a provisional
   * external power budget. The traction limit assumes 0.6 shoe-floor friction.
   *
   * @param context The occurrence at the carrier's entry placement.
   * @param props The carrier, one or two distinct hands, and the resistance.
   * @returns The effort or a failure naming the invalid resistance or handle.
   */
  export function measurePush(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IMeasurePush,
  ):
    | IAutoMovieMotionHumanCustodyPushed
    | IAutoMovieMotionHumanMeasureFailure {
    const measured: ReturnType<typeof measureCustodyPush> = measureCustodyPush(
      context,
      props,
    );
    return measured.success ? measured.effort : measured;
  }

  /**
   * Toss a held ball underhand with one hand and a stated release velocity.
   *
   * Name a fixed world frame for the ball's origin at release. The swing moves
   * forward and up through it below shoulder level. `back` starts the stroke's
   * symmetric swing about `time`. When absent, the swing on each side takes
   * half the shorter of the wind-up and recovery windows.
   *
   * The ball stays in its entry grip until release. The digits open from
   * `time` and the arm returns by `end`. The part emits `release` at `time`
   * and `recover` at `end`. `launch` takes over the ball's displayed frame
   * at the exact authored world velocity.
   *
   * @param context The occurrence's context.
   * @param props The prop, hand, world release frame, velocity and instants.
   * @returns The arm stroke, grip window, cues and ball launch.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on unsupported styles,
   *   aims, hand counts, frames or clocks, `affordance` when the prop is outside
   *   the one-handed rigid ball domain, and `reach` when the stroke or release
   *   cannot reach its authored geometry.
   */
  export function toss<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IToss<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { arm, side, aim, point, release, end } = prepareCustodyToss(
      context,
      props,
    );
    const flight: IAutoMovieMotionHumanPreparedPart = launch(
      AutoMovieMotionHumanAuthoring.over(context, [arm]),
      {
        phases: props.phases,
        prop: props.prop,
        sides: [side],
        time: props.time,
        aim,
        followDisplayedHand: true,
      },
    );
    AutoMovieMotionHumanRefusal.Bound.reach(
      "point",
      AutoMovieEngineVector3.distance(flight.launches[0]!.point, point),
      AutoMovieEngineFilmTolerance.REFINEMENT,
    );
    const opened: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanHand.shape(
      context,
      { phases: props.phases, side, shape: "flat", start: props.time },
    );
    const part: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
      arm,
      flight,
      opened,
    ]);
    return {
      ...part,
      events: [
        { name: "release", time: release },
        { name: "recover", time: end },
      ],
    };
  }

  /**
   * Juggle props in a siteswap pattern with both hands: a cascade, a shower, or
   * any vanilla siteswap, for a stated number of throws.
   *
   * Use it for a whole juggling run. Use `toss` and
   * `AutoMovieMotionHumanIntercept.take` for one throw and its catch.
   *
   * Throws leave on the pattern's beats, on the parabola the height gives, and
   * are caught by the hand the pattern names. The hands carry each prop from its
   * catch to its next throw on a minimum-jerk path.
   *
   * Result: both arms and hands, a hold and a launch per throw, and the events
   * `throw<n>` and `catch<n>` from 1. It reports the default `reach.margin`.
   *
   * The balls must have a single spherical collider. Stage each in its
   * first throwing hand. Declare terminal drops if the final catches would
   * put more than one ball in a hand.
   *
   * Modeled on siteswap.js `src/schedulise.js` (MIT) at
   * 02aacd4564eaf3ab7b2ecbb70f490761cee7061a. The beat follows Shannon's
   * juggling theorem, `(F + D) H = (V + D) N`.
   *
   * @param context The occurrence's context.
   * @param props The pattern, its height and dwell, the props and the start.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `pattern`) for a
   *   siteswap that is invalid or collides: use one `measureJuggle` accepts.
   *   `parameter` (axis `props`) for a count other than the pattern's: pass that
   *   many. `affordance` (axis `props[i]`) for a prop not in its hand: take it
   *   first. `parameter` (axis `height`) for a height that leaves no vacant time
   *   in a hand, with the least height: throw higher.
   */
  export function juggle<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IJuggle<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareCustodyJuggle(context, props, ballistic);
  }

  /**
   * Read a juggling pattern's schedule without performing it: how many props it
   * needs, its beat, and each throw's hands, release, catch and height.
   *
   * Use it before `juggle` to size the phases and the props. Times count from the
   * first throw, seconds. Nothing moves, and skill and seed change nothing.
   *
   * Modeled on siteswap.js `src/validate.js` and `src/schedulise.js` (MIT) at
   * 02aacd4564eaf3ab7b2ecbb70f490761cee7061a.
   *
   * @param _context The occurrence's context.
   * @param props The pattern, height, dwell, throws and drops.
   * @returns The schedule, or why there is none. `parameter` (axis `pattern`)
   *   for an invalid or colliding siteswap. `parameter` (axis `height`) for one
   *   that leaves no vacant time in a hand, with the least height.
   */
  export function measureJuggle(
    _context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IJugglePattern,
  ):
    | IAutoMovieMotionHumanCustodyJuggled
    | IAutoMovieMotionHumanMeasureFailure {
    return measureCustodyJuggle(props);
  }

  /**
   * Read the walking speed a carried load leaves the performer: the speed whose
   * metabolic rate equals the unloaded walk's.
   *
   * Use it to set a walking command's speed for someone carrying a box, a child
   * or a pack. Use `measurePush` for a load on wheels.
   *
   * The result's `speed` is metres per second and `share` the part of the
   * unloaded speed kept. A load of 0 returns the speed as given. Skill and seed
   * change nothing.
   *
   * No open source answers it. The closed form is Pandolf, Givoni and Goldman
   * 1977, "Predicting energy expenditure with loads while standing or walking
   * very slowly", J Appl Physiol 43:577.
   *
   * @param context The occurrence's context.
   * @param props The load, the unloaded speed and the ground's grade.
   * @returns The loaded speed and the share of the unloaded one. `parameter`
   *   (axis `load`) for a load the rate cannot carry while walking, with the
   *   greatest load.
   */
  export function pace(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IPace,
  ):
    | IAutoMovieMotionHumanCustodyPaced
    | IAutoMovieMotionHumanMeasureFailure {
    return measureCustodyPace(context.body.profile.mass, props);
  }

  /**
   * Which hand holds a prop as the action enters, and how: the hand, the prop's
   * frame in the hand's grip frame, and since when.
   *
   * Use it to choose the holding hand from the entry state instead of asking
   * the caller (a cloth beaten with whichever hand holds it).
   *
   * Inputs: `prop`, the prop's subject; `seconds`, the second the custody is
   * read, since the action's start. The entry's custody holds until a part of
   * this act ends it, so every second of the act before such a part reads the
   * same record.
   *
   * Result: the custody, or null when no hand holds the prop. `since` is 0: a
   * hold the action enters with began at or before its start.
   *
   * Refusals: `participant` (axis `side`) when the holding hand has no bone in
   * the body.
   *
   * Variation: none.
   *
   * @param context The occurrence's context.
   * @param props The prop and the second.
   * @returns The custody, or null.
   */
  export function held(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IHeld,
  ): IAutoMovieMotionHumanCustody.ICustody | null {
    const side: AutoMovieHumanSide | undefined =
      context.entry.holds.right === props.prop
        ? "right"
        : context.entry.holds.left === props.prop
          ? "left"
          : undefined;
    if (side === undefined) return null;
    return {
      subject: context.subject,
      side,
      offset: motionHumanHeld(context, side, props.prop).frame,
      start: 0,
    };
  }

  /**
   * A prop's mass in kilograms: what its model declares, else the caller's
   * fallback, else 0.09 kg (a cup of tea).
   *
   * Use it to scale a load-dependent default, such as a hand-over's shared hold
   * (`handover.hold`), by passing the result as
   * `AutoMovieMotionHumanDefaults.value`'s `load`.
   *
   * Inputs: `prop`, the prop's subject; `fallback`, kilograms when the prop
   * declares no mass (0.09 when absent).
   *
   * Result: kilograms. No refusal and no variation.
   *
   * @param context The occurrence's context.
   * @param props The prop and the fallback.
   * @returns Kilograms.
   */
  export function mass(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IMass,
  ): number {
    return context.prop(props.prop).prop.body?.mass ?? props.fallback ?? MASS;
  }

  /**
   * Keeps a held prop in its hands through a window, turned with the hand or
   * kept upright.
   *
   * Use it for an action that moves the body while the hands keep a prop (a
   * tray carried while walking, a cup kept level through a turn). To move the
   * prop itself along a path, use `move`; to set it down, `place`.
   *
   * Inputs: `phases` and `from`/`to`, the window; `prop`, the held prop;
   * `sides`, the holding hands, each of which must hold it as the action
   * enters; `orientation`, `hand` (the prop turns with the hand) or `upright`
   * (its own +Y kept on the world's up by the least turn of the wrist;
   * `hand` when absent).
   *
   * Result: a grip contact window per hand over the window, held without
   * claiming the hand's channel (the digits keep the grip the action entered
   * with unless another part of the act writes them, as a trigger's press
   * does), and a hold on each hand that continues past the action.
   *
   * Refusals: `affordance` (axis `prop`) when a hand does not hold the prop;
   * pick it up with that hand first.
   *
   * Variation: none.
   *
   * @param context The occurrence's context.
   * @param props The phases, the prop, the hands, the orientation and the
   *   window.
   * @returns The part.
   */
  export function carry<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ICarry<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.time(props.end);
    const motionEnd: number = props.phases.end;
    const helds: readonly IAutoMovieMotionHumanHeld.IHeld[] = props.sides.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanHeld.IHeld =>
        motionHumanHeld(context, side, props.prop),
    );
    return prepareHumanPart({
      tracks: props.orientation === "upright"
        ? helds.map((held) =>
            prepareHumanLevelTrack({
              start,
              end,
              bone: `${held.side}Hand`,
              axis: AutoMovieEngineQuaternion.rotateVector(
                held.frame.rotation,
                { x: 0, y: 1, z: 0 },
              ),
            }),
          )
        : [],
      contacts: helds.map(
        (held: IAutoMovieMotionHumanHeld.IHeld): IAutoMovieMotionHumanPreparedContact =>
          humanCustodyGrip(
            held.side,
            props.prop,
            start / motionEnd,
            end / motionEnd,
          ),
      ),
      holds: helds.map(
        (held: IAutoMovieMotionHumanHeld.IHeld): IAutoMovieMotionHumanPreparedHold => ({
          ...humanHeldHold(context, held),
          start: start / motionEnd,
        }),
      ),
    });
  }

  /**
   * Set a held prop at a rest, wear or mount destination and release it.
   *
   * The prop's `via` site, or its origin, arrives at `time`. For a rest, the
   * bearing site meets the destination frame within the film's `SITE` bound
   * in metres and `attitude` degrees (`SITE_ATTITUDE` by default) at the
   * arrival and release keys. Author the destination at the bearing site,
   * including the offset to the bearing face if placing by the prop origin.
   *
   * The grip ends and finger opening starts at `holdEnd`, or at `time` when
   * omitted. A wear or mount takes custody then. The hand retracts by `end`.
   * The final approach travels `setback` metres along `approach` in the
   * destination frame. When omitted, it reads `place.setback` and extends
   * the default straight approach of a laid `wear` socket to clear the
   * part of the wearable that extends along that socket's inward `+Y`.
   *
   * @param context The occurrence's context.
   * @param props The prop, the hand, the destination and the instants.
   * @returns The reach, hand opening and custody transfer as one part.
   * @throws {AutoMovieMotionHumanRefusal} When the held prop, timing, bond or
   *   target cannot be admitted, including a rest outside its contact bounds.
   */
  export function place<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IPlace<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      props.side,
      props.prop,
    );
    if (props.bond !== undefined && props.target.type !== "wear")
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "bond",
        value: props.target.type,
        feasible: { kind: "alternatives", values: ["wear"] },
        reason: "only a worn prop keeps a tie after it is placed",
        fix: "wear the prop to tie it, or drop the bond",
      });
    const read: IAutoMovieMotionHumanDefault.INumbered | undefined =
      props.setback === undefined
        ? defaulted(context, "place.setback")
        : undefined;
    const laid: boolean =
      props.target.type === "wear" && props.target.offset === undefined;
    const wearable: IAutoMovieMotionHumanProp | undefined =
      read !== undefined && laid && props.via === "wear" && props.approach === undefined
        ? context.prop(props.prop).prop
        : undefined;
    const socket: IAutoMovieTransform | undefined = wearable?.affordances?.find(
      (affordance: IAutoMovieAffordance): boolean => affordance.id === "wear",
    )?.frame;
    const clearance: number = wearable !== undefined && socket !== undefined
      ? custodySiteExtent(wearable, socket, "above")
      : 0;
    const setback: number = props.setback ?? Math.max(read!.value, clearance);
    const goal: IAutoMovieMotionHumanEffectorGoal = {
      effector: {
        type: "held",
        prop: props.prop,
        ...(props.via === undefined ? {} : { site: props.via }),
      },
      target: humanCustodyFrame(props.target),
      align: laid ? "contact" : "frame",
      ...(props.approach === undefined ? {} : { approach: props.approach }),
      setback,
      retreat: props.retreat ?? setback,
      track: "frozen",
      ...(props.freedom === "preferred"
        ? {}
        : props.freedom !== undefined
          ? { freedom: props.freedom }
          : laid
            ? {
                // The laid site's +Y goes into the surface it is laid on, in
                // the hand's frame, the axis its turn on the surface frees.
                freedom: {
                  type: "slab",
                  normal:
                    props.via === undefined
                      ? AutoMovieEngineQuaternion.rotateVector(
                          held.frame.rotation,
                          { x: 0, y: 1, z: 0 },
                        )
                      : prepareHumanHeldPoint(held)(props.via).direction,
                },
              }
            : {}),
    };
    const release: Instant = props.holdEnd ?? props.time;
    const end: number = props.phases.time(release);
    const motionEnd: number = props.phases.end;
    const rest: boolean = props.target.type === "rest";
    if (rest && props.attitude !== undefined && props.attitude < 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "attitude",
        value: props.attitude,
        feasible: { kind: "range", minimum: 0, maximum: Infinity, unit: "deg" },
        reason: "a placement attitude bound is a nonnegative angle",
        fix: "give the allowable turn in nonnegative degrees",
      });
    const reach: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanReach.arm(context, {
        phases: props.phases,
        side: props.side,
        stages: [
          ...(props.stages ?? []),
          { type: "goal", goal, start: props.time, end: release },
        ],
        start: props.start,
        back: props.end,
        ...(props.recourse === undefined ? {} : { recourse: props.recourse }),
        ...(props.keep === undefined ? {} : { keep: props.keep }),
        upright: props.upright ?? props.end,
      });
    if (rest)
      admitCustodyRest(
        AutoMovieMotionHumanAuthoring.over(context, [reach]),
        props,
        goal.target,
        props.phases.time(props.time),
        end,
      );
    return joinHumanParts([
      reach,
      AutoMovieMotionHumanHand.shape(context, {
        phases: props.phases,
        side: props.side,
        shape: "relaxed",
        start: release,
        end: props.end,
      }),
      prepareHumanPart({
        contacts: [humanCustodyGrip(held.side, props.prop, 0, end / motionEnd)],
        defaults: read === undefined ? [] : [read.use],
        ...prepareHumanCustodyPlaced(
          context,
          props.prop,
          props.target,
          props.bond,
        )(end / motionEnd),
      }),
    ]);
  }

  /**
   * Hands a held prop to another performer at a shared meeting, the giver's
   * half of a hand-over.
   *
   * Use it in the giver's law with the meeting both laws read
   * (`AutoMovieMotionHumanMeeting.share`); the receiver's law calls `receive`
   * on the same meeting. To set the prop down instead, use `place`.
   *
   * Inputs:
   *
   * - `phases`: the act's phases, which must name `contact` (the prop reaches the
   *   meeting), `release` (the giver lets go) and `end` (the hand is back);
   * - `prop`: the held prop, the giving hand's when absent;
   * - `side`: the giving hand;
   * - `meeting`: the shared meeting; this performer plays one of its roles;
   * - `outcome`: `transfer` (absent: the hand holds at the meeting through the
   *   shared hold and opens at `release`), `withdraw` (pulled back as soon as
   *   it arrives, keeping the prop) or `decline` (held through the shared hold
   *   and pulled back, keeping the prop);
   * - `orientation`: `upright` keeps the prop's +Y on the world's up on the way,
   *   its yaw free; `hand` when absent;
   * - `stages`: goals after the meeting, on the same trajectory.
   *
   * The giver opens only after the receiver's grip has closed at the meeting
   * and `handover.overlap` has passed, so both hands hold in between.
   *
   * Result: the arm's reach to the giver's contact frame and back
   * (`AutoMovieMotionHumanReach.arm`), a grip window to `release` (a transfer)
   * or through the action, the hand relaxing after `release` in a transfer, and
   * for `withdraw` and `decline` a hold past the action. It reports
   * `handover.overlap`.
   *
   * Refusals: `affordance` (axis `prop`) when the hand holds nothing or another
   * prop; `participant` (axis `meeting`) when this performer plays no role of
   * the meeting; `parameter` (axis `phases`) when `release` falls less than
   * `handover.overlap` after the meeting's contact, which would open the
   * giver's hand before the receiver's grip holds, or the contact clock
   * disagrees with the meeting; `reach` as
   * `AutoMovieMotionHumanReach.arm`.
   *
   * Variation: through the reach's timing and any later goals. The offer
   * meets the given position exactly.
   *
   * Source: hand-over studies of giver release after receiver grasp (Chan et
   * al. 2012; Mason and MacKenzie 2005).
   *
   * @param context The occurrence's context.
   * @param props The prop, the hand, the meeting, the outcome and the stages
   *   after.
   * @returns The part.
   */
  export function give<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IGive<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const prop: string | undefined =
      props.prop ??
      (props.side === "left"
        ? context.entry.holds.left
        : context.entry.holds.right);
    if (prop === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: props.side,
        reason: `the ${props.side} hand holds nothing to give`,
        fix: "pick the prop up with the giving hand first",
      });
    const outcome: IAutoMovieMotionHumanCustody.IGive["outcome"] =
      props.outcome ?? "transfer";
    const contact: Instant = "contact" as Instant;
    const release: Instant = "release" as Instant;
    const opens: number = props.phases.time(release);
    const dwell: number = opens - props.meeting.time;
    const overlap: IAutoMovieMotionHumanDefault.INumbered = defaulted(
      context,
      "handover.overlap",
    );
    if (outcome === "transfer" && dwell < overlap.value - 1e-9)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "phases",
        value: dwell,
        feasible: {
          kind: "range",
          minimum: overlap.value,
          maximum: null,
          unit: "s",
        },
        reason:
          "the giver would open before the receiver's grip has held for the overlap",
        fix: "hold at the meeting at least the overlap before the release",
      });
    const frame: IAutoMovieRigidTransform = frameOf(context, props.meeting);
    const at: number = handoverContact(props.phases, contact, props.meeting);
    const motionEnd: number = props.phases.end;
    if (opens < at || opens >= motionEnd)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "phases",
        value: opens,
        feasible: {
          kind: "range",
          minimum: at,
          maximum: motionEnd,
          unit: "s",
          open: "maximum",
        },
        reason: "the offer needs time to retract after it ends",
        fix: "name release at or after contact and before the action ends",
      });
    const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      props.side,
      prop,
    );
    const kept: boolean = outcome !== "transfer";
    const end: number = kept ? motionEnd : opens;
    const upright: ReturnType<typeof prepareCustodyOffer> | undefined =
      props.orientation === "upright"
        ? prepareCustodyOffer(context.body, held, frame, end)
        : undefined;
    const goal: IAutoMovieMotionHumanEffectorGoal = {
      effector: { type: "hand", side: props.side, surface: "grip" },
      target: { type: "world", transform: upright?.frame ?? frame },
      align: "frame",
      track: "frozen",
    };
    return joinHumanParts([
      AutoMovieMotionHumanReach.arm(context, {
        phases: props.phases,
        side: props.side,
        stages: [
          outcome === "withdraw"
            ? { type: "goal", goal, start: contact, touch: true }
            : { type: "goal", goal, start: contact, end: release, touch: true },
          ...(props.stages ?? []),
        ],
        back: "end" as Instant,
      }),
      ...(kept
        ? []
        : [
            AutoMovieMotionHumanHand.shape(context, {
              phases: props.phases,
              side: props.side,
              shape: "relaxed",
              start: release,
            }),
          ]),
      prepareHumanPart({
        tracks: upright === undefined ? [] : [upright.level],
        events:
          kept || props.phases.events().some((event) => event.name === "release")
            ? []
            : [{ name: "release", time: opens }],
        contacts: [humanCustodyGrip(props.side, prop, 0, end / motionEnd)],
        defaults: [overlap.use],
        holds: kept ? [humanHeldHold(context, held)] : [],
      }),
    ]);
  }

  /**
   * Takes a prop a partner hands over at a shared meeting, the receiver's half
   * of a hand-over: the hand grips the prop's free site at the receiver's
   * contact frame and takes custody as the digits close.
   *
   * Use it in the receiver's law with the same meeting the giver's `give`
   * reads. Place a moving giver before the receiver so the receiver can fit
   * the offered prop's displayed site at contact.
   *
   * Inputs: `phases`, which must name `contact` (the grip closes) and `end`;
   * `prop`, the prop handed over (absent: a mimed pass, the hand meeting the
   * frame with nothing in it); `site`, the prop's site the hand grips; `side`,
   * the receiving hand; `meeting`, the shared meeting; `outcome`, `transfer`
   * (absent), `withdraw` (the hand stops `place.setback` short and returns
   * empty) or `decline` (the hand stays where it is); `stages`, goals after the
   * take, such as the prop brought to the carrying posture (`{ type: "place",
   * name: "carry" }`).
   *
   * Result: in a transfer, `gripClosed` at contact, a grip continuing past the
   * action, and `taken` at the end. In a withdraw, the arm reaches short of
   * the frame and returns. In a decline, there is no motion.
   *
   * Refusals: `participant` (axis `meeting`) when this performer plays no role
   * of the meeting; `parameter` (axis `phases`) when the contact clock disagrees
   * with the meeting; `affordance` (axis `prop`, `site` or `side`) when the
   * prop has its own placement, the site is unavailable or the receiving hand
   * is occupied; the grip's and the reach's refusals.
   *
   * Variation: through the grip and the reach.
   *
   * @param context The occurrence's context.
   * @param props The prop, the site, the hand, the meeting, the outcome and the
   *   stages after.
   * @returns The part.
   */
  export function receive<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IReceive<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const outcome: IAutoMovieMotionHumanCustody.IReceive["outcome"] =
      props.outcome ?? "transfer";
    const contact: Instant = "contact" as Instant;
    const frame: IAutoMovieRigidTransform = frameOf(context, props.meeting);
    const at: number = handoverContact(props.phases, contact, props.meeting);
    if (outcome === "decline") return prepareHumanPart({});
    if (outcome === "withdraw" || props.prop === undefined) {
      const short: IAutoMovieMotionHumanDefault.INumbered | undefined =
        outcome === "withdraw"
          ? defaulted(context, "place.setback")
          : undefined;
      return joinHumanParts([
        AutoMovieMotionHumanReach.arm(context, {
          phases: props.phases,
          side: props.side,
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "hand", side: props.side, surface: "grip" },
                target: {
                  type: "offset",
                  of: { type: "world", transform: frame },
                  transform: {
                    position: { x: 0, y: short?.value ?? 0, z: 0 },
                    rotation: IDENTITY.rotation,
                  },
                },
                align: "frame",
                track: "frozen",
              },
              start: contact,
              touch: true,
            },
          ],
          back: "end" as Instant,
        }),
        prepareHumanPart({ defaults: short === undefined ? [] : [short.use] }),
      ]);
    }
    if (
      props.site === undefined ||
      !AutoMovieMotionHumanFrame.affords(context, {
        prop: props.prop,
        sites: [props.site],
        time: at,
      })
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "site",
        value: props.site ?? props.prop,
        reason: "a received prop needs a declared site for the hand to grip",
        fix: "name the prop's free site the receiving hand takes",
      });
    const occupied: string | undefined = context.entry.holds[props.side];
    if (occupied !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "side",
        value: props.side,
        reason: `the receiving hand already holds ${occupied}`,
        fix: "free the receiving hand before the exchange",
      });
    const offered: IAutoMovieMotionHumanProp = context.prop(props.prop).prop;
    if (offered.fixed === true || offered.motion !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: props.prop,
        reason: "the offered prop's own placement would override the receiving grip",
        fix: "offer a movable prop whose displayed frame can follow the receiving hand",
      });
    const grip: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanGrip.on(
      context,
      {
        phases: props.phases,
        target: { type: "site", entity: props.prop, site: props.site },
        side: props.side,
        time: contact,
        take: true,
        ...(props.stages === undefined ? {} : { stages: props.stages }),
      },
    );
    return joinHumanParts([
      grip,
      prepareHumanPart({
        events: props.phases.events().some((event) => event.name === "taken")
          ? []
          : [{ name: "taken", time: props.phases.end }],
      }),
    ]);
  }

  /**
   * Moves a held prop along authored poses with one hand or two: a long tool
   * swung through its stroke, an infant laid in a cradle hold, a loop lifted
   * over a head.
   *
   * Use it when the prop's own pose is what the act states and the hands
   * follow. To carry the prop wherever the body takes it, use `carry`; to
   * strike or point with a held tool's tip, use `AutoMovieMotionHumanReach.arm`
   * with a held effector.
   *
   * When several performers hold it, or no hand leads, use `share`.
   *
   * Inputs: `phases`; `prop`, held by the lead hand as the action enters;
   * `path`, the prop's poses (`pose`, in `frame`) at instants (`at`), in clock
   * order, joined as one minimum-jerk trajectory; `frame`, the frame target the
   * poses are in; `lead`, the hand that holds the prop rigidly; `support`, a
   * second hand on a live site of the prop (`site`) with the freedom it keeps
   * there (`freedom`: a cylinder with slide for a shaft), closing at `from`
   * (the first key when absent) and letting go at `to` (holding past the action
   * when absent), as a hand joins a mug's other grip and leaves again;
   * `orientation`, as in `carry`.
   *
   * Result: the lead arm's reach through every key with the held prop as the
   * effector, staying at the last one; the support hand's grip on its site,
   * closing at the first key; a grip window and a hold past the action for the
   * lead hand.
   *
   * Refusals: `affordance` (axis `prop`) when the lead hand does not hold the
   * prop; `parameter` (axis `path`) for an empty path; the reach's and the
   * grip's refusals for a key beyond either arm.
   *
   * The reach tries `recourse` in order and returns the body by `upright`
   * (the last key when absent). An empty ladder refuses a key beyond reach.
   *
   * Variation: through the reach.
   *
   * @param context The occurrence's context.
   * @param props The prop, the path, its frame, the hands and the orientation.
   * @returns The part.
   */
  export function move<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IMove<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      props.lead,
      props.prop,
    );
    const first: IAutoMovieMotionHumanCustody.IKey<Instant> | undefined =
      props.path[0];
    if (first === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "path",
        value: 0,
        reason: "a move names no pose of the prop",
        fix: "give the prop's pose at one instant at least",
      });
    const last: IAutoMovieMotionHumanCustody.IKey<Instant> = props.path.at(-1)!;
    const upright: Instant = props.upright ?? last.time;
    const uprightTime: number = props.phases.time(upright);
    const frameAt: ((t: number) => IAutoMovieRigidTransform) | undefined =
      props.orientation === "upright"
        ? AutoMovieMotionHumanFrame.prepareAt(context, { target: props.frame })
        : undefined;
    const stages: IAutoMovieMotionHumanReach.IStage<Instant>[] = props.path.map(
      (
        key: IAutoMovieMotionHumanCustody.IKey<Instant>,
      ): IAutoMovieMotionHumanReach.IStage<Instant> => ({
        type: "goal",
        goal: {
          effector: { type: "held", prop: props.prop },
          target: {
            type: "offset",
            of: props.frame,
            transform: frameAt === undefined
              ? key.pose
              : uprightPose(key.pose, frameAt(props.phases.time(key.time)).rotation),
          },
          align: "frame",
          track: "live",
        },
        start: key.time,
      }),
    );
    if (uprightTime < props.phases.time(last.time))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "upright",
        value: upright,
        reason: "the upright instant precedes the last prop key",
        fix: "return the body at or after the last key",
      });
    const reach: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.arm(
      context,
      {
        phases: { ...props.phases, end: uprightTime },
        side: props.lead,
        stages,
        upright,
        ...(props.recourse === undefined ? {} : { recourse: props.recourse }),
      },
    );
    const lead: IAutoMovieMotionHumanPreparedPart = {
      ...reach,
      tracks: reach.tracks.map((track) =>
        track.type === "limb" && track.limb === `${props.lead}Arm`
          ? { ...track, end: props.phases.end }
          : track,
      ),
    };
    return joinHumanParts([
      lead,
      ...(props.support === undefined
        ? []
        : [
            AutoMovieMotionHumanGrip.on(
              AutoMovieMotionHumanAuthoring.over(context, [lead]),
              {
                phases: props.phases,
                target: {
                  type: "site",
                  entity: props.prop,
                  site: props.support.site,
                },
                side: props.support.side,
                freedom: props.support.freedom,
                time: props.support.start ?? first.time,
                ...(props.support.end === undefined
                  ? {}
                  : { release: props.support.end }),
              },
            ),
          ]),
      prepareHumanPart({
        contacts: [humanCustodyGrip(props.lead, props.prop, 0, 1)],
        holds: [humanHeldHold(context, held)],
      }),
    ]);
  }

  /**
   * Moves a held prop with or within its hand without putting it down: twisted
   * with the hand about one of the prop's axes, shifted in a still hand to the
   * grip another of its sites takes, rolled across the fingers, or passed to
   * the performer's other hand.
   *
   * Use it for a key turned in a lock, a cap unscrewed, a pen brought into a
   * writing grip, a coin walked across the hand, or a fork passed to the right
   * hand and turned tines up at the American switch. To pass a prop to another
   * performer, use `give` and `receive`; to set it down and take it again, use
   * `place` and `AutoMovieMotionHumanGrip.on`; for a second hand that joins a
   * held prop's other grip and leaves again while the first keeps it, use
   * `move` with a `support`.
   *
   * Inputs: `phases`, `from`, `to`, the window the move takes (a law states it,
   * about 0.6 s a quarter turn); `prop`, `side`, the held prop and its hand;
   * `move`, one of:
   *
   * - `twist`: `axis`, the prop's site whose +X is the axis line; `angle`,
   *   degrees, right-handed about +X; an exact turn keeps the axis line fixed
   *   while the hand and the prop rotate together by the requested angle;
   * - `shift`: `site`, the prop's site the hand ends holding; the prop moves in
   *   the still hand to where a grip of that site holds it, its origin on a
   *   straight line and its rotation along the shortest arc;
   * - `roll`: `site`, the prop's round site, which states its radius; the prop
   *   rolls without slipping from the forefinger's pad to the little finger's,
   *   turning about the palm's normal by that distance over the radius;
   * - `pass`: `site`, the prop's site the other hand grips (not one the giving
   *   hand holds); `turn`, degrees about that site's +X, right-handed, through
   *   which the giving hand turns the prop on the way (none when absent); the
   *   receiving hand closes on the site at `to`, both hands hold for
   *   `handover.overlap`, and then the giving hand's grip ends.
   *
   * A shift between fixed sites of a rigid prop uses minimum jerk over the
   * window. The digits keep their entry shape and the hold continues with
   * the offset the shift leaves. This is a rigid offset change in the frame
   * of the original grip, whose producer continues to carry the prop. The
   * shift starts with the displayed entry offset, then settles at the offset
   * a grasp of the target site takes. The settled offset rides the hand even
   * when a later arm part moves it.
   *
   * A shift keeps the arm still over the move window. The grip contact
   * carries the prop through the action and retains its settled offset without
   * claiming the digit channel. A pass instead gives the receiving hand's grip
   * (`AutoMovieMotionHumanGrip.on` with `take`), the giving hand's grip
   * window until the overlap ends, the giving arm's turn when one is
   * asked, and reports `handover.overlap`.
   *
   * Refusals: `affordance` (axis `prop`) when the hand does not hold the prop;
   * `parameter` (axis `to`) for a window that does not move forward; `reach`
   * (axis `move.angle`) for a twist beyond the forearm's whole
   * pronation-supination arc, 160 degrees (turn it in several regrips, the prop
   * held by what it is turned in between); `affordance` (axis `move.site`) for
   * a site of another entity, and (axis `move`) for a site the prop does not
   * declare; `parameter` (axis `move.site`) for a rolled site with no radius;
   * `reach` (axis `move.axis`) for a twist without a bounded arm path around
   * the axis; `affordance` (axis `move.site`) for a roll without its pad contact
   * path; `affordance` (axis `prop`) for a shift without a single holding hand
   * and rigid, fixed-site geometry. The range check on a twist is an outer
   * bound. The feasible turn about the authored axis also depends on the
   * opening wrist pose and on the arm path that keeps the axis fixed.
   *
   * For a pass, `affordance` (axis `move.site`) for a site the giving hand
   * holds (within half the hand's length of its grip), `affordance` (axis
   * `side`) when the other hand already holds something, and `parameter` (axis
   * `to`) when the overlap would outlast the action.
   *
   * Variation: none.
   *
   * Source: the forearm's arc, 80 degrees of pronation and 80 of supination
   * (American Academy of Orthopaedic Surgeons 1965); rolling without slipping.
   *
   * @param context The occurrence's context.
   * @param props The prop, the hand, the move and the window.
   * @returns The part.
   */
  export function regrip<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IRegrip<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      props.side,
      props.prop,
    );
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.time(props.end);
    const motionEnd: number = props.phases.end;
    if (!(end > start))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: end,
        feasible: {
          kind: "range",
          minimum: start,
          maximum: motionEnd,
          unit: "s",
          open: "minimum",
        },
        reason: "a regrip needs a window that moves forward",
        fix: "end the move at an instant after it starts",
      });
    const move: IAutoMovieMotionHumanCustody.IRegripMove = props.move;
    if (move.type === "twist" && Math.abs(move.angle) > FOREARM)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "move.angle",
        value: move.angle,
        feasible: {
          kind: "range",
          minimum: -FOREARM,
          maximum: FOREARM,
          unit: "degrees",
        },
        reason: `a turn of ${move.angle} degrees exceeds the forearm's whole arc`,
        fix: "turn the prop in several regrips, each within the forearm's arc",
      });
    if (
      (move.type === "shift" || move.type === "roll") &&
      (move.site.entity ?? props.prop) !== props.prop
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "move.site",
        value: move.site.entity,
        feasible: { kind: "alternatives", values: [props.prop] },
        reason: "a regrip moves the hand to a site of the prop it holds",
        fix: "name a site of the held prop",
      });
    if (move.type !== "pass")
      return prepareFixedHeldPropRegrip(context, held, move, {
        start,
        end,
        motionEnd,
      });
    return passed(context, props, held, move, { start, end });
  }

  /**
   * Launches a held prop into flight at an instant: a pass, a shot, a throw, a
   * bowl, a dribble's push.
   *
   * Use it at the release of a throwing or pushing act; the arm's own swing
   * comes from `AutoMovieMotionHumanReach.strike` or `arm`. To hand the prop to
   * a partner who takes it in hand, use `give`. A catcher takes the prop out of
   * its flight with `AutoMovieMotionHumanGrip.on` and `take`.
   *
   * Inputs: `phases` and `at`, the release instant; `prop`; `sides`, the
   * releasing hands, each holding the prop as the action enters, or from
   * `from`, the instant an earlier launch's rebound of the same act put it
   * back in them (a dribble's next push); `aim`, one of:
   *
   * - `target`: a frame target read at the arrival second, so a moving receiver
   *   is led, reached `seconds` after release (more than 0): the velocity is
   *   the parabola's through it, `v = (target − point − ½·g·t²) / t`;
   * - `angle`: a frame target read at the release second, reached when released
   *   `elevation` degrees above the horizontal: the speed is the closed form
   *   `v² = g·R² / (2·cos²θ·(R·tanθ − Δy))` over the horizontal distance R and
   *   the rise Δy (a basketball shot near 52°, Tran and Silverberg 2008);
   * - `speed`: a fixed world point reached at the given release speed. The
   *   flight binds the lower arc by default, or the high arc when selected,
   *   from the displayed release. The prop must fly without drag;
   * - `velocity`: the release velocity itself, world metres per second;
   * - `rebound`: a push that bounces the prop once on `surface` (the floor under
   *   the release point when absent, taken as level) and brings it back to
   *   where the releasing hand holds it at `at`, the surface returning the
   *   prop's own restitution of its vertical speed.
   *
   * The hand's pose at release comes from the parts beneath
   * (`AutoMovieMotionHumanAuthoring.over`). Aim a portable sphere by its centre
   * and other props by their frame origin. The launch record's point always
   * holds the prop's frame origin.
   *
   * Result: a grip window per hand from `from` (the start when absent) that
   * ends at the release, held without claiming the hand's channel, so a grip
   * or a hand shape of the same act writes the digits; the launch record; and
   * for a rebound each releasing hand's hold again from `at`.
   *
   * Refusals: `parameter` (axis `from`) when `from` is not before the
   * release; `affordance` (axis `prop`) when a hand does not hold the prop as
   * the action enters and no `from` is given, or
   * a rebounding prop declares no restitution; `parameter` (axis `aim.seconds`)
   * for a flight time that is not positive, and (axis `aim.at`) for a rebound
   * instant not after the release; `reach` (axis `aim.elevation`) when no
   * release speed at that angle reaches the target (raise the angle above the
   * line to the target), and (axis `aim.at`) when the release point or the hand
   * is not above the bouncing surface. A fixed-speed launch refuses
   * `parameter` (axis `aim.speed`) for a speed that is not positive and
   * `reach` (axis `target`) when that speed cannot reach the point. Flight
   * preparation refuses `parameter` (axis `aim`) with drag.
   *
   * Variation: a target or angle aim's arrival scatters within its `tolerance`
   * (metres the arrival may miss; `contact.touch` when absent): the endpoint
   * spread of the thrower's skill for the throw's distance and twice the
   * tolerance (`AutoMovieMotionHumanVariation.accuracy`), drawn once per
   * occurrence as a bounded offset (`AutoMovieMotionHumanVariation.offset`, key
   * `custody.release`) and reported in the part's variations; the feasibility
   * of an angle is judged on the nominal target. A speed, velocity or rebound
   * is exact. The release point follows the arm's swing, whose coordination
   * is the reach's.
   *
   * Source: projectile motion under uniform gravity; a frictionless bounce with
   * a coefficient of restitution.
   *
   * @param context The occurrence's context.
   * @param props The phases, the prop, the hands, the release instant and the
   *   aim.
   * @returns The part.
   */
  export function launch<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ILaunch<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const release: number = props.phases.time(props.time);
    const motionEnd: number = props.phases.end;
    // The hands take the prop at the entry, or from a rebound of the same act.
    const taken: number =
      props.start === undefined ? 0 : props.phases.time(props.start);
    if (props.start === undefined)
      props.sides.forEach((side: AutoMovieHumanSide): void => {
        motionHumanHeld(context, side, props.prop);
      });
    else if (!(taken < release))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "from",
        value: taken,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: release,
          unit: "s",
          open: "maximum",
        },
        reason: "the hands would release the prop before they take it",
        fix: "take the prop back at an instant before its release",
      });
    const aim: IAutoMovieMotionHumanCustody.IAim<Instant> = props.aim;
    admitTargetFlight(aim);
    const back: number | undefined =
      aim.type === "rebound" ? props.phases.time(aim.time) : undefined;
    if (back !== undefined && !(back > release))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "aim.at",
        value: back,
        feasible: {
          kind: "range",
          minimum: release,
          maximum: motionEnd,
          unit: "s",
          open: "minimum",
        },
        reason: "the hand would take the prop back before it is released",
        fix: "take the prop back at an instant after the release",
      });
    const reboundProp: IAutoMovieMotionHumanProp | undefined =
      aim.type === "rebound" ? context.prop(props.prop).prop : undefined;
    const restitution: number | undefined = reboundProp?.body?.restitution;
    if (aim.type === "rebound" && restitution === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: props.prop,
        reason: `${props.prop} declares no restitution to bounce back with`,
        fix: "give the prop's model a restitution, or launch it at a target",
      });
    const scattered: IScatter = prepareScatter(
      context,
      props.prop,
      aim,
    )(release);
    // A ball (one sphere collider on a portable prop) flies and bounces as a
    // ball, spinning off the surface's friction, not as a sliding point.
    const prop: IAutoMovieMotionHumanProp =
      reboundProp ?? context.prop(props.prop).prop;
    const sphere: IAutoMovieMotionPropLaunch.ISphere | undefined = sphered(
      prop,
    );
    // The grip offset comes from entry. The parts beneath pose that grip at
    // the launch and, for a rebound, at the return to the same hand.
    const heldFrame: (t: number) => IAutoMovieRigidTransform =
      prepareHumanFrame(context, { type: "held", prop: props.prop })(
        prepareHumanBeneath(context),
      ).at;
    const frame: IAutoMovieRigidTransform = heldFrame(release);
    const point: IAutoMovieVector3 = frame.position;
    // A world aim uses the sphere's centre while the record keeps its origin.
    const aimed: IAutoMovieVector3 = launchAimPoint(frame, sphere, aim.type);
    const receiving: AutoMovieHumanSide | undefined = back === undefined
      ? undefined
      : props.sides.find(
        (side: AutoMovieHumanSide): boolean => context.entry.holds[side] === props.prop,
      );
    const flight: IPlannedAim = prepareReleased(
      context, heldFrame, aim, restitution,
    )({
      time: release,
      back,
      point: aimed,
      shift: scattered.shift,
      returning: receiving === undefined ? undefined
        : motionHumanHeld(context, receiving, props.prop),
      ball: back === undefined || sphere === undefined
        ? undefined
        : prepareBounced(prop.body, sphere)(frame),
    });
    const launch: IAutoMovieMotionPropLaunch = {
      prop: props.prop,
      time: release,
      point,
      ...flight,
      touching: props.sides,
      ...(sphere === undefined ? {} : { sphere }),
    };
    return prepareHumanPart({
      defaults: scattered.defaults,
      variations: scattered.variations,
      contacts: props.sides.map(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedContact =>
          humanCustodyGrip(
            side,
            props.prop,
            taken / motionEnd,
            release / motionEnd,
            props.followDisplayedHand,
          ),
      ),
      launches: [launch],
      holds:
        back === undefined
          ? []
          : props.sides.map(
              (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedHold => ({
                side,
                prop: props.prop,
                start: back / motionEnd,
                rebound: launch,
              }),
            ),
    });
  }

  /**
   * Looses a prop that rests on a launcher the hand holds back (an arrow on a
   * drawn string, a dart in a blowpipe): at the instant the hand opens, the
   * prop leaves along its own line from one of its points to another, at the
   * launcher's speed plus the releasing hand's velocity.
   *
   * Use it for a prop the hand does not hold itself; a prop in hand is
   * `launch`'s. The speed is the launcher's (a bow's `launchSpeed` at the
   * string's travel), which the law reads from the launcher's archetype.
   *
   * Inputs: `phases` and `at`, the loosing instant; `prop`, the loosed prop;
   * `side`, the releasing hand; `from` and `to`, the prop's points whose line
   * it flies along; `speed`, metres per second along that line, not negative.
   *
   * Result: the launch record, read at `at` on the body the parts beneath
   * carry (`AutoMovieMotionHumanAuthoring.over`): the prop's own frame there,
   * and its velocity. It claims no channel.
   *
   * Refusals: `parameter` (axis `speed`) for a negative or non-finite speed;
   * `affordance` (axis `from` or `to`) for a point the prop does not declare.
   * No variation.
   *
   * Source: a free projectile leaving its launcher along its shaft.
   *
   * @param context The occurrence's context.
   * @param props The phases, the instant, the prop, the hand, its line and
   *   the speed.
   * @returns The part.
   */
  export function loose<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ILoose<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    if (!(props.speed >= 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "speed",
        value: props.speed,
        feasible: { kind: "range", minimum: 0, maximum: null, unit: "m/s" },
        reason: "a loosed prop leaves at a speed that is not negative",
        fix: "give the launcher's launch speed in metres per second",
      });
    const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
    function local(axis: "from" | "to", name: string): IAutoMovieVector3 {
      const point: IAutoMovieMotionHumanProp["points"][string] | undefined =
        reader.prop.points[name];
      if (point === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis,
          value: `${props.prop}.${name}`,
          feasible: {
            kind: "alternatives",
            values: Object.keys(reader.prop.points),
          },
          reason: `${props.prop} has no point named ${name}`,
          fix: "name points the loosed prop declares",
        });
      return point.point;
    }
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        local("to", props.to),
        local("from", props.from),
      ),
    );
    const release: number = props.phases.time(props.time);
    const frame: IAutoMovieRigidTransform = reader.frame(
      context.offset + release,
    );
    // The releasing hand's velocity on the body the parts beneath carry.
    const hand: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareSample(
      context,
      {
        target: {
          type: "link",
          link: props.side === "left" ? "leftHand" : "rightHand",
        },
      },
    )(release).velocity;
    return prepareHumanPart({
      launches: [
        {
          prop: props.prop,
          time: release,
          point: frame.position,
          rotation: frame.rotation,
          velocity: AutoMovieEngineVector3.add(
            hand,
            AutoMovieEngineVector3.scale(
              AutoMovieEngineQuaternion.rotateVector(frame.rotation, along),
              props.speed,
            ),
          ),
        },
      ],
    });
  }

  /**
   * Declares the held prop the act works with as a tool: its working point and
   * the line it works along, which later actions (a hammer's next strike, the
   * audit of a saw's stroke) read from the plan.
   *
   * Use it in a law whose held prop does the work at its tip or face (a hammer,
   * a pen, a saw, a screwdriver). To move the tip itself, aim a
   * `AutoMovieMotionHumanReach.arm` goal with a held effector at that site.
   *
   * Inputs: `prop`; `side`, the holding hand (the hand that holds the prop as
   * the action enters when absent); `tip`, the prop's site at the working
   * point; `from`, its site at the other end of the working line (none when
   * absent); `edge`, a site along a blade's cutting edge (none when absent).
   *
   * Result: the tool record, one per act. It claims no channel.
   *
   * Refusals: `affordance` (axis `prop`) when no hand, or not that hand, holds
   * the prop; `affordance` (axis `point`) for a site the prop does not declare.
   * No variation.
   *
   * @param context The occurrence's context.
   * @param props The prop, the hand and its working sites.
   * @returns The part.
   */
  export function tool(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ITool,
  ): IAutoMovieMotionHumanPreparedPart {
    const side: AutoMovieHumanSide | undefined =
      props.side ??
      (context.entry.holds.right === props.prop
        ? "right"
        : context.entry.holds.left === props.prop
          ? "left"
          : undefined);
    if (side === undefined || context.entry.holds[side] !== props.prop)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: props.prop,
        reason: `${props.prop} does not enter in the working hand`,
        fix: "pick up the tool before declaring its working sites",
      });
    const sites: readonly IAutoMovieAffordance[] =
      context.prop(props.prop).prop.affordances ?? [];
    for (const point of [props.tip, props.from, props.edge])
      if (
        point !== undefined &&
        !sites.some(({ id }: IAutoMovieAffordance): boolean => id === point)
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "point",
          value: `${props.prop}.${point}`,
          feasible: {
            kind: "alternatives",
            values: sites.map(({ id }: IAutoMovieAffordance): string => id),
          },
          reason: `${props.prop} declares no contact named ${point}`,
          fix: "name one of the held tool's working sites",
        });
    return prepareHumanPart({
      wields: {
        prop: props.prop,
        side,
        tip: props.tip,
        ...(props.from === undefined ? {} : { from: props.from }),
        ...(props.edge === undefined ? {} : { edge: props.edge }),
      },
    });
  }

  /**
   * What setting a prop down later asks of the grip taken now: the grip must
   * let the arm lay the prop at its resting attitude, or align the prop's own
   * socket with the receiving one.
   *
   * Use it as the body of a placing law's `demands`, from the same destination
   * the law's `place` uses, so the earlier pick-up chooses a grasp the
   * placement can finish (end-state comfort, Rosenbaum et al. 2001).
   *
   * Inputs: `ahead`, the look-ahead the vocabulary gives the law; `prop`,
   * `side`, the prop and the hand that will place it; `target`, the
   * destination; `via`, the prop's own socket laid on a mount.
   *
   * Result: the demands: one for a world rest at its attitude or a socket mount
   * through `via`, none otherwise, for another prop or hand, or for a receiver
   * an authored track moves (fitted when its placement starts).
   *
   * Refusals: `affordance` (axis `onto`) when a socket the mount names is
   * absent. No variation.
   *
   * @param ahead The look-ahead of the law that will set the prop down.
   * @param props The prop, the hand, the destination and the socket.
   * @returns The demands.
   */
  export function demands(
    ahead: IAutoMovieMotionHumanActionLaw.IAhead,
    props: IAutoMovieMotionHumanCustody.IDemands,
  ): readonly IAutoMovieMotionHumanActionLaw.IDemand[] {
    const placement: IAutoMovieMotionHumanPutDownPlacement | undefined =
      humanCustodyPlacement(props);
    return placement === undefined
      ? []
      : humanCustodyDemands({ ...ahead, params: placement });
  }
}

/*
 * The peak torso angle by load, with the handle at the waist and the shoulder,
 * degrees.
 */
interface IHaulAngles {
  waist: number;
  shoulder: number;
}

/* The angles of a push by load (Lett and McGill 2006, figure 9). */
const PUSH_ANGLES: Readonly<
  Record<IAutoMovieMotionHumanCustody.IHaulLean["load"], IHaulAngles>
> = {
  light: { waist: 7.2, shoulder: 7.0 },
  moderate: { waist: 14.3, shoulder: 17.4 },
  heavy: { waist: 18.7, shoulder: 25.1 },
};

/* The angles of a pull by load (Lett and McGill 2006, figure 9). */
const PULL_ANGLES: Readonly<
  Record<IAutoMovieMotionHumanCustody.IHaulLean["load"], IHaulAngles>
> = {
  light: { waist: 13.8, shoulder: 13.9 },
  moderate: { waist: 14.3, shoulder: 19.1 },
  heavy: { waist: 17.7, shoulder: 21.8 },
};

/*
 * The forearm's whole pronation-supination arc, degrees: 80 each way (American
 * Academy of Orthopaedic Surgeons 1965).
 */
const FOREARM: number = 160;

/*
 * A prop's mass when neither it nor the caller states one, kilograms: a cup of
 * tea (provisional; the hand-over study's lightest object, Doehring et al.
 * 2020, weighed 0.09 kg).
 */
const MASS: number = 0.09;

/*
 * The identity frame.
 */
const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** Reuse a named phase event only when it records this exact transfer. */
function transferEvent(
  events: readonly IAutoMovieMotionEvent[],
  name: "taken" | "released",
  time: number,
): readonly IAutoMovieMotionEvent[] {
  const event: IAutoMovieMotionEvent | undefined = events.find(
    (event: IAutoMovieMotionEvent): boolean => event.name === name,
  );
  if (event === undefined) return [{ name, time }];
  if (Math.abs(event.time - time) > 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "time",
      value: time,
      reason: `the "${name}" event is at ${event.time} s and custody changes at ${time} s`,
      fix: "align the event and the transfer instant",
    });
  return [];
}

/*
 * A held prop passed to the performer's other hand: the receiving hand grips
 * its site and closes at `to`, both hands hold for `handover.overlap`, then
 * the giving hand's grip ends; with a turn, the giving hand turns the prop
 * about the receiving site's +X over the window. The giving hand occupies the
 * site whose point lies within half the hand's length of its grip socket.
 */
function passed<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IRegrip<Instant>,
  held: IAutoMovieMotionHumanHeld.IHeld,
  move: IAutoMovieMotionHumanCustodyRegripPass,
  window: IWindow,
): IAutoMovieMotionHumanPreparedPart {
  const motionEnd: number = props.phases.end;
  const receiving: AutoMovieHumanSide =
    props.side === "left" ? "right" : "left";
  if ((move.site.entity ?? props.prop) !== props.prop)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "move.site",
      value: move.site.entity,
      feasible: { kind: "alternatives", values: [props.prop] },
      reason: "a pass hands over the prop the giving hand holds",
      fix: "name a site of the held prop",
    });
  const occupied: string | undefined =
    receiving === "left" ? context.entry.holds.left : context.entry.holds.right;
  if (occupied !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "side",
      value: receiving,
      reason: `the ${receiving} hand already holds ${occupied}`,
      fix: "free the receiving hand before the pass",
    });
  const site: IAutoMovieVector3 = prepareHumanHeldPoint(held)(
    move.site.site,
  ).point;
  if (Math.hypot(site.x, site.y, site.z) < context.body.measure.hand / 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "move.site",
      value: move.site.site,
      reason: `the ${props.side} hand already holds ${props.prop} at ${move.site.site}`,
      fix: "pass the prop by a site the giving hand leaves free",
    });
  const overlap: IAutoMovieMotionHumanDefault.INumbered = defaulted(
    context,
    "handover.overlap",
  );
  const release: number = window.end + overlap.value;
  if (release > motionEnd + 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: window.end,
      feasible: {
        kind: "range",
        minimum: window.start,
        maximum: motionEnd - overlap.value,
        unit: "s",
        open: "minimum",
      },
      reason:
        "both hands could not hold for the overlap before the action ends",
      fix: "close the receiving grip at least the overlap before the end",
    });
  const degrees: number = move.turn ?? 0;
  AutoMovieMotionHumanRefusal.Bound.within(
    "move.turn",
    degrees,
    -FOREARM,
    FOREARM,
    "degrees",
  );
  const turn: IAutoMovieMotionHumanPreparedPart | undefined = degrees === 0
    ? undefined
    : prepareCustodyAxialTurn(context, held, move.site.site, degrees, {
        start: window.start,
        end: window.end,
        through: release,
        motionEnd,
      });
  const receivingContext: IAutoMovieMotionHumanActionContext =
    turn === undefined
      ? context
      : withTurningProp(context, turn, held.prop, motionEnd);
  return joinHumanParts([
    ...(turn === undefined ? [] : [turn]),
    AutoMovieMotionHumanGrip.on(receivingContext, {
      phases: props.phases,
      target: { type: "site", entity: props.prop, site: move.site.site },
      side: receiving,
      start: props.start,
      time: props.end,
      take: true,
    }),
    prepareHumanPart({
      contacts: [
        humanCustodyGrip(props.side, props.prop, 0, release / motionEnd),
      ],
      defaults: [overlap.use],
    }),
  ]);
}

/** Read the prop from the hand turning it while planning the incoming grip. */
function withTurningProp(
  context: IAutoMovieMotionHumanActionContext,
  turn: IAutoMovieMotionHumanPreparedPart,
  prop: string,
  end: number,
): IAutoMovieMotionHumanActionContext {
  const under: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [turn]);
  const held: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
    context, { type: "held", prop },
  )(prepareHumanBeneath(under, end)).at;
  const before: IAutoMovieMotionHumanPropReader = context.prop(prop);
  const frame: IAutoMovieMotionHumanPropReader["frame"] =
    (t: number): IAutoMovieRigidTransform => held(t - context.offset);
  const reader: IAutoMovieMotionHumanPropReader = {
    ...before,
    frame,
    restsThrough: (): boolean => false,
    ...(before.snapshot === undefined ? {} : {
      snapshot: (t: number): IAutoMovieMotionHumanPropReader.ISnapshot => ({
        ...before.snapshot!(t),
        frame: frame(t),
      }),
    }),
    ...(before.prepareSite === undefined ? {} : {
      prepareSite(site: string): (t: number) => IAutoMovieRigidTransform {
        const read: (t: number) => IAutoMovieRigidTransform = before.prepareSite!(site);
        return (t: number): IAutoMovieRigidTransform =>
          AutoMovieEngineRigidTransform.prepareCompose(frame(t))(
            AutoMovieEngineRigidTransform.prepareRelative(before.frame(t))(read(t)),
          );
      },
    }),
  };
  return {
    ...under,
    prop: (subject: string): IAutoMovieMotionHumanPropReader =>
      subject === prop ? reader : context.prop(subject),
  };
}

/*
 * A window of seconds since the action's start.
 */
interface IWindow {
  start: number;
  end: number;
}

/*
 * This performer's contact frame of a shared meeting.
 */
function frameOf(
  context: IAutoMovieMotionHumanActionContext,
  meeting: IAutoMovieMotionHumanCustody.IGive["meeting"],
): IAutoMovieRigidTransform {
  const role: { name: string } | undefined = meeting.meeting.roles.find(
    (r: { subject: string }): boolean => r.subject === context.subject,
  );
  const frame: IAutoMovieRigidTransform | undefined =
    role === undefined ? undefined : meeting.frames[role.name];
  if (frame === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "meeting",
      value: context.subject,
      feasible: {
        kind: "alternatives",
        values: meeting.meeting.roles.map(
          (r: { subject: string }): string => r.subject,
        ),
      },
      reason: `${context.subject} plays no role of the meeting`,
      fix: "share the meeting with a role this performer plays",
    });
  return frame;
}

/*
 * The release velocity a launch's aim asks, from the release point read on
 * the composed posture: a parabola through a target at a flight time, angle
 * or speed, a stated velocity, or a single bounce back into the hand.
 * A rebound uses the same prepared attachment at its own return second.
 */
function prepareReleased<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  heldFrame: (t: number) => IAutoMovieRigidTransform,
  aim: IAutoMovieMotionHumanCustody.IAim<Instant>,
  restitution: number | undefined,
): (release: IReleased) => IPlannedAim {
  if (aim.type === "speed") {
    AutoMovieMotionHumanRefusal.Bound.above("aim.speed", aim.speed, 0, "m/s");
    return (release: IReleased): IPlannedAim => {
      const solution: IAutoMovieBallisticSolution | null =
        AutoMovieEngineAir.prepareSolveBallisticLaunch(
          release.point,
          aim.speed,
          AutoMovieEngineGravity.DOWN,
          aim.arc === "high" ? "high" : "direct",
        )(aim.point);
      if (solution === null)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "target",
          value: aim.point,
          reason: "the prop cannot reach this point at the stated speed",
          fix: "aim at a closer point or raise the release speed",
        });
      return { velocity: solution.velocity, aim };
    };
  }
  if (aim.type !== "rebound") {
    const aimed: ReturnType<typeof prepareAimed> = prepareAimed(context, aim);
    return (release: IReleased): IPlannedAim =>
      aimed(release.time, release.point, release.shift);
  }
  const surface: ((t: number) => IAutoMovieRigidTransform) | undefined =
    aim.surface === undefined
      ? undefined
      : AutoMovieMotionHumanFrame.prepareAt(context, { target: aim.surface });
  return (release: IReleased): IPlannedAim => {
    const hand: IAutoMovieVector3 = heldFrame(release.back!).position;
    const floor: number = (
      surface ?? AutoMovieMotionHumanFrame.prepareAt(context, {
        target: { type: "surface", under: release.point },
      })
    )(release.time).position.y;
    const velocity: IAutoMovieVector3 | undefined =
      prepareHumanCustodyRebound(
        floor,
        restitution!,
        AutoMovieEngineGravity.STANDARD,
        release.ball,
      )(release.point, hand, release.back! - release.time);
    if (velocity === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "aim.at",
        value: release.back!,
        reason:
          "the release point or the hand is not above the surface the prop bounces on",
        fix: "release and take the prop back above the surface",
      });
    const returning: IAutoMovieMotionHumanHeld.IHeld | undefined = release.returning;
    return {
      velocity,
      ...(returning === undefined ? {} : {
        rebound: {
          time: release.back!,
          side: returning.side,
          grip: returning.frame,
          floor,
          restitution: restitution!,
        },
      }),
    };
  };
}

/** Solve target, angle and velocity aims for either a release or an impact. */
function prepareAimed(
  context: IAutoMovieMotionHumanActionContext,
  aim: Exclude<IAutoMovieMotionHumanCustody.IStrikeAim, { type: "deflect" }>,
): (
  t: number,
  point: IAutoMovieVector3,
  shift?: IAutoMovieVector3,
) => IPlannedAim {
  switch (aim.type) {
    case "velocity":
      return (): IPlannedAim => ({ velocity: { ...aim.velocity } });
    case "target": {
      const target: (t: number) => IAutoMovieRigidTransform =
        AutoMovieMotionHumanFrame.prepareAt(context, { target: aim.target });
      return (
        t: number,
        point: IAutoMovieVector3,
        shift?: IAutoMovieVector3,
      ): IPlannedAim => {
        const arrival: IAutoMovieVector3 = target(t + aim.duration).position;
        const goal: IAutoMovieVector3 = shift === undefined
          ? arrival
          : shifted(arrival, shift);
        return {
          velocity: ballistic(point, goal, aim.duration),
          aim: { point: goal, duration: aim.duration },
        };
      };
    }
    case "angle": {
      const aimed: (t: number) => IAutoMovieRigidTransform =
        AutoMovieMotionHumanFrame.prepareAt(context, { target: aim.target });
      return (
        t: number,
        point: IAutoMovieVector3,
        shift?: IAutoMovieVector3,
      ): IPlannedAim => {
        const target: IAutoMovieVector3 = aimed(t).position;
        const angle: IAutoMovieMotionPropLaunchAimAngle = {
          type: "angle",
          point: target,
          elevation: aim.elevation,
          ...(shift === undefined ? {} : { scattered: shifted(target, shift) }),
        };
        return { velocity: aimHumanCustodyAngle(point, angle), aim: angle };
      };
    }
  }
}

interface IPlannedAim {
  velocity: IAutoMovieVector3;
  aim?: NonNullable<IAutoMovieMotionPropLaunch["aim"]>;
  rebound?: IAutoMovieMotionPropLaunch.IRebound;
}

/** Move a held frame by the wrist's translation without changing its attitude. */
function translatedGrip(
  frame: IAutoMovieRigidTransform,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  return {
    rotation: frame.rotation,
    position: AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineVector3.subtract(to, from),
    ),
  };
}

/** A target aim has a positive flight time. */
function admitTargetFlight(
  aim: IAutoMovieMotionHumanCustody.IAim<string> | IAutoMovieMotionHumanCustody.IStrikeAim,
): void {
  if (aim.type !== "target" || aim.duration > 0) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "aim.seconds",
    value: aim.duration,
    feasible: {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
      open: "minimum",
    },
    reason: "a launch needs a positive flight time to its target",
    fix: "give the time the prop takes to reach the target",
  });
}

/** Aim spheres by their centres while keeping their prop origin in the launch record. */
function launchAimPoint(
  frame: IAutoMovieRigidTransform,
  sphere: IAutoMovieMotionPropLaunch.ISphere | undefined,
  kind: IAutoMovieMotionHumanCustody.IAim<string>["type"],
): IAutoMovieVector3 {
  return sphere !== undefined &&
    (kind === "target" || kind === "angle" || kind === "speed")
    ? AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, sphere.centre),
      )
    : frame.position;
}

/*
 * What a launch's velocity is read from at its release.
 */
interface IReleased {
  /** The release second. */
  time: number;
  /** A rebound's return second. */
  back: number | undefined;
  /** The release point, world. */
  point: IAutoMovieVector3;
  /** The arrival scatter of a target or angle aim. */
  shift: IAutoMovieVector3;
  /** The original registration of the hand that takes the rebound. */
  returning: IAutoMovieMotionHumanHeld.IHeld | undefined;
  /** A ball's bounce, for a rebound; a point's when absent. */
  ball: IHumanCustodyReboundBall | undefined;
}

/*
 * The sphere a launched ball flies as: the one sphere collider of a portable
 * prop, about its prop-local centre, with no tangential loss for a ball that
 * declares a restitution but no friction (as the performance bounces it);
 * none for any other prop.
 */
function sphered(
  prop: IAutoMovieMotionHumanProp,
): IAutoMovieMotionPropLaunch.ISphere | undefined {
  const shape = portableHumanPropSphere(prop);
  if (shape === undefined) return undefined;
  const body: IAutoMovieMotionHumanProp["body"] = prop.body;
  const friction: number | null | undefined =
    body?.kineticFriction ?? body?.friction;
  return {
    radius: shape.radius,
    centre: shape.transform.position,
    ...(body?.restitution !== undefined &&
    (friction === null || friction === undefined)
      ? { tangentialFriction: 0 }
      : {}),
  };
}

/*
 * A launched ball's bounce as the performance resolves it: its origin's
 * height above its underside at the release, its friction on the surface and
 * its gyration (`HumanPropOutcome`: a uniform solid's 2/5 when it declares
 * none).
 */
function prepareBounced(
  body: IAutoMovieMotionHumanProp["body"],
  sphere: IAutoMovieMotionPropLaunch.ISphere,
): (frame: IAutoMovieRigidTransform) => IHumanCustodyReboundBall {
  const ball: (lift: number) => IHumanCustodyReboundBall =
    prepareHumanCustodyReboundBall(body, sphere);
  return (frame: IAutoMovieRigidTransform): IHumanCustodyReboundBall =>
    ball(
      sphere.radius - AutoMovieEngineQuaternion.rotateVector(frame.rotation, sphere.centre).y,
    );
}

/*
 * The release velocity whose parabola under gravity passes through `target`
 * `t` seconds after leaving `point`.
 */
function ballistic(
  point: IAutoMovieVector3,
  target: IAutoMovieVector3,
  t: number,
): IAutoMovieVector3 {
  return {
    x: (target.x - point.x) / t,
    y: (target.y - point.y + 0.5 * AutoMovieEngineGravity.STANDARD * t * t) / t,
    z: (target.z - point.z) / t,
  };
}

/** Keep an authored prop key's position and align its own +Y to world up. */
function uprightPose(
  pose: IAutoMovieRigidTransform,
  frame: IAutoMovieQuaternion,
): IAutoMovieRigidTransform {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const world: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    frame,
    pose.rotation,
  );
  const correction: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
    AutoMovieEngineQuaternion.rotateVector(world, up),
    up,
  );
  return {
    position: pose.position,
    rotation: AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(frame),
      AutoMovieEngineQuaternion.multiply(correction, world),
    ),
  };
}

/*
 * A numeric default's value for this occurrence and its use.
 */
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

/*
 * A launch's arrival scatter: the offset of the arrival point, drawn once for
 * the occurrence, with the defaults and variation readings it took.
 */
interface IScatter {
  shift: IAutoMovieVector3;
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[];
  variations: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/*
 * The arrival scatter of a launch aimed at a target: the endpoint's spread
 * for the throw's distance and the target's width (`Variation.accuracy`),
 * drawn as one bounded offset keyed "custody.release" (`Variation.offset`) and
 * kept within the aim's tolerance (`contact.touch` when it states none). The
 * distance is measured from where the hand holds the prop as the action
 * enters, so the draw and its report are fixed with the part. A stated
 * velocity and a rebound are exact.
 */
function prepareScatter<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
  aim: IAutoMovieMotionHumanCustody.IAim<Instant>,
): (t: number) => IScatter {
  if (aim.type !== "target" && aim.type !== "angle")
    return (): IScatter => ({ shift: ZERO, defaults: [], variations: [] });
  const touch: IAutoMovieMotionHumanDefault.INumbered | undefined =
    aim.tolerance === undefined
      ? defaulted(context, "contact.touch")
      : undefined;
  const tolerance: number = aim.tolerance ?? touch!.value;
  const aimed: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target: aim.target });
  const lead: number = aim.type === "target" ? aim.duration : 0;
  const held: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, {
      target: { type: "held", prop },
    });
  return (t: number): IScatter => {
    const target: IAutoMovieVector3 = aimed(t + lead).position;
    const from: IAutoMovieVector3 = held(0).position;
    const accurate: IAutoMovieMotionHumanVariation.IAccurate =
      AutoMovieMotionHumanVariation.accuracy(context, {
        distance: Math.hypot(
          target.x - from.x,
          target.y - from.y,
          target.z - from.z,
        ),
        target: 2 * tolerance,
      });
    const drawn: IAutoMovieMotionHumanVariation.IOffsetted =
      AutoMovieMotionHumanVariation.offset(context, {
        key: "custody.release",
        deviation: accurate.scatter,
        bound: tolerance,
        dimensions: 3,
      });
    return {
      shift: { x: drawn.offset[0]!, y: drawn.offset[1]!, z: drawn.offset[2]! },
      defaults: touch === undefined ? [] : [touch.use],
      variations: [...accurate.uses, drawn.use],
    };
  };
}

/*
 * A point moved by an offset.
 */
function shifted(
  point: IAutoMovieVector3,
  shift: IAutoMovieVector3,
): IAutoMovieVector3 {
  return { x: point.x + shift.x, y: point.y + shift.y, z: point.z + shift.z };
}

/*
 * No offset.
 */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
