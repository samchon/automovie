import {
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieBodyMeasure,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanAuthoringHold,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyJuggled,
  IAutoMovieMotionHumanCustodyPaced,
  IAutoMovieMotionHumanCustodyPushed,
  IAutoMovieMotionHumanCustodyRegripPass,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanPutDownPlacement,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPropLaunch,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { humanCustodyAngled, humanCustodyDemands, humanCustodyFrame, humanCustodyGrip, humanCustodyPlaced, humanCustodyPlacement, humanCustodyRebound, humanCustodyUprightPosture } from "../compose/internal/HumanCustody";
import type { IHumanCustodyReboundBall } from "../compose/internal/HumanCustody";
import { motionHumanHeld } from "../compose/internal/motionHumanHeld";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "./AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand } from "./AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";
import {
  humanRegripInHand,
  humanRegripStill,
  humanRegripTwist,
} from "../compose/internal/HumanRegrip";
import { humanHeldHold, humanHeldPoint } from "../compose/internal/motionHumanHeld";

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
   * Cradle a carried body (an infant) in one elbow's crook, the other hand
   * under it, with an optional rocking sway.
   *
   * Result: a part on both arms; holds on the prop from `at`; a sway of
   * `sway.amplitude` metres at `sway.period` seconds when given.
   *
   * Modeled on three.js `Object3D.attach`, which keeps the held body in the crook's frame.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, instant, prop, crook and sway.
   * @returns The part.
   * @todo Not implemented: the call throws until its body lands.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `prop`) for a prop
   *   without a crook site: give it one.
   */
  export function cradle<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ICradle<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanCustody.cradle",
      [context, props],
    );
  }

  /**
   * Strike a prop the performer does not hold: the prop leaves from where it
   * lies or flies at `at`, with the velocity `aim` asks, or rebounds off the
   * effector's surface.
   *
   * The meeting itself is the caller's `AutoMovieMotionHumanReach.strike` or
   * `leg` on the prop's place at `at`. A `deflect` reflects the incoming
   * velocity about the effector's surface normal, scaled by the prop's
   * restitution. Use `toss` for a held prop. Result: a part with one prop launch at `at` and a contact
   * event named `at`; no hold and no support window on the prop.
   *
   * Modeled on an impulse at a contact point (Bullet `btRigidBody::applyImpulse`).
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, prop, effector, instant and aim.
   * @returns The part.
   * @todo Not implemented: the call throws until its body lands.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `prop`) for a fixed
   *   or worn prop: strike a loose one; `reach` (axis `aim`) as `launch` for an
   *   aim no velocity meets; `affordance` (axis `aim`) for a deflect off a prop
   *   with no restitution: give the prop's body one.
   */
  export function strike<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IStrike<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanCustody.strike",
      [context, props],
    );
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
   * Result: a part driving the prop's hinges.
   *
   * Modeled on Discrete Elastic Rods (Bergou et al. 2008), as their reference implementation turns each hinge.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, prop, plant, top hand and window.
   * @returns The part.
   * @todo Not implemented: the call throws until its body lands.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `prop`) for a prop
   *   with no hinges: give it a hinged rig; `reach` (axis `plant`) when the
   *   chord exceeds the pole's length: plant nearer.
   */
  export function bend<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IBendPole<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanCustody.bend",
      [context, props],
    );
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
   * @todo Not implemented: the call throws until its body lands.
   * @throws {AutoMovieMotionHumanRefusal} `participant` (axis `from`) for a
   *   partner that does not hold the prop at `at`: seize it while held;
   *   `affordance` (axis `hand`) for a hand already holding: free it.
   */
  export function seize<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ISeize<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanCustody.seize",
      [context, props],
    );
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
   * @todo Not implemented: the call throws until its body lands.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `prop`) when no
   *   hand holds the prop: hold it first; `participant` (axis `to`) for a
   *   partner whose plan seizes nothing then: place its `seize` earlier.
   */
  export function cede<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ICede<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanCustody.cede",
      [context, props],
    );
  }

  /**
   * Read how far a prop's solids reach past one of its sites along the site's
   * `+Y`, metres: how deep a hat sits below its `wear` socket, whose `+Y`
   * points down from the inside crown onto the head.
   *
   * Use it to size a placement's straight last stretch, so a deep prop (a
   * helmet) comes onto its destination along the site's line from where all of
   * it clears, never through it from the side. A laid site's `+Y` points into
   * what it is laid on, so this is the prop's reach past the contact on that
   * side.
   *
   * Inputs: `prop`, the prop's subject; `site`, one of the prop's affordance
   * ids.
   *
   * Result: metres, 0 or more: the greatest `+Y` extent of the prop's solids
   * in the site's frame, read exactly from each shape's bounds; 0 for a prop
   * without solids or one lying wholly on the site's `-Y` side.
   *
   * Refusals: `affordance` (axis `site`) for a site the prop does not declare,
   * with the ids it declares; name one of them.
   *
   * Variation: none; skill and seed change nothing.
   *
   * Source: each shape's exact bounds in the site's frame
   * (`AutoMovieEnginePhysics.physicalShapeBounds`), as three.js
   * `Box3.setFromObject(object, true)` takes precise bounds.
   *
   * @param context The occurrence's context.
   * @param props The prop and its site.
   * @returns Metres, not negative.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `site`) for a site
   *   the prop lacks: name one it has.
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
    // The prop's pose that puts the site's frame on the world's, so each
    // shape's bounds read in the site's frame.
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      site.rotation,
    );
    const pose: IAutoMovieRigidTransform = {
      position: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.scale(site.translation, -1),
      ),
      rotation: inverse,
    };
    return Math.max(
      0,
      ...(model.shapes ?? []).map(
        (shape: IAutoMoviePhysicalShape): number =>
          AutoMovieEnginePhysics.physicalShapeBounds(pose, shape).max.y,
      ),
    );
  }

  /**
   * Hold one rigid prop with several hands while it moves on its own path: a box
   * in two hands, a stretcher between two people, a staff that changes hands.
   *
   * Use it when the prop's path is the act and every hand follows. Use `move`
   * when one performer's lead hand carries the prop. Use `carry` when the prop
   * goes where the body takes it, and `cradle` for a body in the elbow's crook.
   *
   * Each performer's act passes the same holders and path, and gets the part of
   * its own hands. The prop moves on a minimum-jerk path through its keys, read
   * in `frame` at every second, so every hand stays on its site while it walks.
   * A hand that closes or opens at an instant leaves the others' holds intact.
   *
   * Result: the acting performer's arms and hands, a grip window and a hold per
   * hand, and the prop's frame through its holders. No event. It reports the
   * defaults `reach.margin` and `reach.recourse` it read.
   *
   * Skill and seed change nothing: the path is exact.
   *
   * Modeled on MoveIt `AttachedBody` (`moveit_core/robot_state/src/attached_body.cpp`
   * at 5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b).
   *
   * @param context The occurrence's context.
   * @param props The prop, its holders, its path and the path's frame.
   * @returns The acting performer's part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `path`) for a path
   *   with no key or keys out of order: give at least one, in clock order.
   *   `parameter` (axis `holders`) when no hand holds at some second: overlap the
   *   holders' windows. `affordance` (axis `holders[i].site`) for a site the prop
   *   lacks or a hand not yet holding it: name a site it has, or give `from`.
   *   `reach` (axis `path[i]`) for a key beyond a hand: bring the key nearer or
   *   allow a recourse.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function share<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IShare<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanCustody.share",
      [context, props],
    );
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
    const { waist, shoulder }: IHaulAngles = (pulled
      ? PULL_ANGLES
      : PUSH_ANGLES)[props.load];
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
   * Push or pull a carrier by its handles: a pram, a trolley, a sled, a bed or a
   * wheelbarrow. The trunk leans into what resists.
   *
   * Use it over a walking base, which carries the feet. Use `measurePush` first
   * to size the walk's speed. Use `carry` for a load the body bears, and
   * `AutoMovieMotionHumanGrip.drive` for a lever or a door.
   *
   * With no `path` the carrier keeps its entry offset from the performer's root
   * and its wheels steer along the travel. With a `path` the carrier follows it
   * and the hands follow the carrier.
   *
   * Result: both arms and the trunk, a grip window per hand on its handle, the
   * carrier's drive, and a lean that meets the resistance. It reports the
   * default `reach.margin`.
   *
   * Skill and seed change nothing: the lean is the statics of the load.
   *
   * Modeled on Jolt `Jolt/Physics/Vehicle/WheeledVehicleController.cpp` at
   * 7f019b736a52c6ab2585583d588308cd50615292.
   *
   * @param context The occurrence's context.
   * @param props The carrier, its handles, its resistance and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `handles[i].site`)
   *   for a site the carrier lacks: name a handle it has. `parameter` (axis
   *   `resistance`) for a force the body's weight cannot meet before its feet
   *   slip, with the greatest force: lighten the load. `reach` (axis `handles`)
   *   for a handle beyond the arms: stand nearer.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function push<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IPush<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanCustody.push",
      [context, props],
    );
  }

  /**
   * Read what pushing or pulling a carrier takes of this performer: the force at
   * the handles, the trunk's lean that meets it and the speed it allows.
   *
   * Use it before `push` to set the walk's speed and the phases' lengths. The
   * force is the resistance as given, or `coefficient` times the weight of the
   * carrier and its load. The lean balances its moment about the feet. Nothing
   * moves.
   *
   * Skill and seed change nothing.
   *
   * Modeled on Jolt `Jolt/Physics/Vehicle/WheeledVehicleController.cpp` at
   * 7f019b736a52c6ab2585583d588308cd50615292.
   *
   * @param context The occurrence's context.
   * @param props The carrier, its handles, the direction and the resistance.
   * @returns The effort, or `parameter` (axis `resistance`) when the body cannot
   *   meet the force, or `affordance` (axis `handles[i].site`) for a site the
   *   carrier lacks.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function measurePush(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IMeasurePush,
  ):
    | IAutoMovieMotionHumanCustodyPushed
    | IAutoMovieMotionHumanMeasureFailure {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanCustody.measurePush",
      [context, props],
    );
  }

  /**
   * Throw a held prop: the wind-up, the swing to the release and the
   * follow-through, with the prop let go toward its aim.
   *
   * Use it for a whole throw, pass, bowl or shot. Use `launch` to release a prop
   * at the end of a swing another command makes. Use `give` for a hand-over and
   * `strike` for a prop nobody holds.
   *
   * The hand reaches the release at the velocity `aim` asks, along the style's
   * path. A ball is aimed by its centre and sits in the palm until it leaves.
   *
   * Result: the throwing arms, hands and shoulder turn, the hold up to `at` and
   * one launch there. Its events are `release` at `at` and `recover` at `to`. It
   * reports the defaults `contact.touch` and `reach.margin`.
   *
   * Skill widens or narrows the arrival's scatter within the tolerance, and how
   * far the body recruits into the swing. The seed picks the landing inside it.
   * A `velocity` aim is exact, and no refusal depends on the seed.
   *
   * Modeled on Bullet `btRigidBody::applyImpulse`
   * (`src/BulletDynamics/Dynamics/btRigidBody.h` at
   * d3afe76132fc76b0f9b2359cbaef47a3766e7fbb). The release state is the
   * projectile's closed form.
   *
   * @param context The occurrence's context.
   * @param props The prop, the hands, the aim, the style and the instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `prop`) when a hand
   *   does not hold the prop as the act enters: take it first. `parameter` (axis
   *   `at`) for instants out of order: order `from`, `back`, `at`, `to`. `reach`
   *   (axis `aim`) when no flight meets the target, with the least speed or the
   *   admissible angles: change the speed, the angle or the target. `reach` (axis
   *   `point`) for a release point beyond the arm: bring it nearer.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function toss<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IToss<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanCustody.toss",
      [context, props],
    );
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
   * Skill and seed scatter the throws' landing inside the hand's reach. The
   * pattern and its beats stay exact.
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
   * @todo Not implemented: the call throws until its body lands.
   */
  export function juggle<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IJuggle<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanCustody.juggle",
      [context, props],
    );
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
   * @param context The occurrence's context.
   * @param props The pattern, height, dwell, throws and drops.
   * @returns The schedule, or why there is none. `parameter` (axis `pattern`)
   *   for an invalid or colliding siteswap. `parameter` (axis `height`) for one
   *   that leaves no vacant time in a hand, with the least height.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function measureJuggle(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IJugglePattern,
  ):
    | IAutoMovieMotionHumanCustodyJuggled
    | IAutoMovieMotionHumanMeasureFailure {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanCustody.measureJuggle",
      [context, props],
    );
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
   * @todo Not implemented: the call throws until its body lands.
   */
  export function pace(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IPace,
  ):
    | IAutoMovieMotionHumanCustodyPaced
    | IAutoMovieMotionHumanMeasureFailure {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanCustody.pace",
      [context, props],
    );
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
    const side: AutoMovieHumanSide | undefined = SIDES.find(
      (s: AutoMovieHumanSide): boolean => context.entry.holds[s] === props.prop,
    );
    if (side === undefined) return null;
    return {
      subject: context.subject,
      side,
      offset: motionHumanHeld(context, side, props.prop).frame,
      since: 0,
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
   * (its own +Y kept on the world's up by the least turn of the hand about its
   * grip, its yaw left where the hand puts it; `hand` when absent).
   *
   * Result: a grip contact window per hand over the window, held without
   * claiming the hand's channel (the digits keep the grip the action entered
   * with unless another part of the act writes them, as a trigger's press
   * does), and a hold on each hand that continues past the action. With
   * `upright`, a `contact`-stage
   * modifier on each arm, which corrects a goal-led arm only.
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
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function carry<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ICarry<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    const duration: number = props.phases.duration;
    const helds: readonly IAutoMovieMotionHumanHeld.IHeld[] = props.sides.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanHeld.IHeld =>
        motionHumanHeld(context, side, props.prop),
    );
    return merge(
      helds.map(
        (
          held: IAutoMovieMotionHumanHeld.IHeld,
        ): IAutoMovieMotionHumanAuthoring.IPart =>
          part({
            contacts: [
              humanCustodyGrip(
                held.side,
                props.prop,
                from / duration,
                to / duration,
              ),
            ],
            modifiers:
              props.orientation === "upright"
                ? [
                    upright(
                      context,
                      held,
                      `custody.carry.${held.side}`,
                      from,
                      to,
                    ),
                  ]
                : [],
            attachments: [
              {
                type: "hold",
                ...humanHeldHold(context, held),
                from: from / duration,
              },
            ],
          }),
      ),
    );
  }

  /**
   * Sets a held prop down at a destination and lets go: to rest on a surface or
   * a world frame, worn on a performer's body, or mounted on another prop's
   * socket.
   *
   * Use it to end a hold at a place. To pass the prop to a partner, use `give`;
   * to launch it into flight, `launch`; to keep holding it while it moves,
   * `move`.
   *
   * Inputs:
   *
   * - `phases`, `from`, `at`, `until`, `to`: the hand leaves at `from`, the prop
   *   reaches the destination at `at`, and the hand holds it there through
   *   `until` (`at` when absent). The hand is back by `to`;
   * - `prop`, `side`: the held prop and the hand that holds it;
   * - `target`: the destination. `rest` puts the prop's frame on a frame target;
   *   `wear` puts it on a performer's bone or body region (`on`, the acting
   *   performer's when its entity is absent), at `offset` in that frame or,
   *   without one, laid against the region's surface with its turn about the
   *   normal free; `mount` lays it on another prop's socket, where it rides
   *   that prop's joints;
   * - `via`: the held prop's own socket that lands on the destination (the prop's
   *   origin when absent);
   * - `freedom`: the prop's admitted rotation (a hat rolling around the crown, a
   *   ring rolling around the finger). `preferred` keeps the point and lets the
   *   arm fit its attitude. Omit to free roll about the normal at a wear site
   *   without an offset, or to prefer the attitude at another target;
   * - `bond`: for a worn prop, a slack tie (`to`: another bone as a link target,
   *   a prop's site such as a chair's back rail, or a world point; `length`,
   *   metres of slack).
   * - `approach`: the direction the prop arrives along, a unit vector in the
   *   destination's frame (-Y, into it, when absent); `setback`: its straight
   *   last stretch, metres (`place.setback` when absent); `retreat`: the
   *   straight first stretch back after release (`setback` when absent);
   * - `recourse`: how the body helps when the destination lies beyond the arm,
   *   tried in order (`reach.recourse` when absent; an empty list refuses);
   *   `upright`: the instant a recruited body is back as it entered (`to` when
   *   absent).
   * - `stages`: goals before the final approach, in clock order. Omit for a
   *   direct approach. `keep`: subjects the carrying arm clears, and any extra
   *   clearance in metres, as in `AutoMovieMotionHumanReach.arm`.
   *
   * Result: the arm's reach to the destination (`AutoMovieMotionHumanReach.arm`
   * with the held prop as its effector), the hand opening from `until`
   * (`AutoMovieMotionHumanHand.shape`, relaxed), a grip contact window that
   * ends at `until`, and from `until` the wear or mount record. A rest leaves
   * the prop where it was laid. It reports `place.setback` when it reads it.
   *
   * Refusals: `affordance` (axis `prop`) when the hand does not hold the prop;
   * `affordance` (axis `target.on`) for a body region the wearer lacks;
   * `parameter` (axis `bond`) for a bond on a prop that is not worn, and (axis
   * `bond.to`) for a tie to anything but a bone, a prop's site or a world
   * point; `reach` as `AutoMovieMotionHumanReach.arm` refuses a destination out
   * of reach.
   *
   * Variation: through the reach.
   *
   * Source: the set-down's transport and aligned final approach (Ossmy et al.
   * 2020, transport then insertion).
   *
   * @param context The occurrence's context.
   * @param props The prop, the hand, the destination and the instants.
   * @returns The part.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function place<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IPlace<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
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
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const setback: number =
      props.setback ?? defaulted(context, "place.setback", uses);
    const laid: boolean =
      props.target.type === "wear" && props.target.offset === undefined;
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
                      : humanHeldPoint(held, props.via).direction,
                },
              }
            : {}),
    };
    const release: Instant = props.until ?? props.at;
    const at: number = props.phases.at(release);
    const duration: number = props.phases.duration;
    return merge([
      AutoMovieMotionHumanReach.arm(context, {
        phases: props.phases,
        side: props.side,
        stages: [
          ...(props.stages ?? []),
          { type: "goal", goal, at: props.at, until: release },
        ],
        from: props.from,
        back: props.to,
        ...(props.recourse === undefined ? {} : { recourse: props.recourse }),
        ...(props.keep === undefined ? {} : { keep: props.keep }),
        upright: props.upright ?? props.to,
      }),
      AutoMovieMotionHumanHand.shape(context, {
        phases: props.phases,
        side: props.side,
        shape: "relaxed",
        from: release,
        to: props.to,
      }),
      part({
        contacts: [humanCustodyGrip(held.side, props.prop, 0, at / duration)],
        defaults: uses,
        attachments: humanCustodyPlaced(
          context,
          props.prop,
          props.target,
          props.bond,
          at / duration,
        ),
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
   * giver's hand before the receiver's grip holds; `reach` as
   * `AutoMovieMotionHumanReach.arm`.
   *
   * Variation: through the reach.
   *
   * Source: hand-over studies of giver release after receiver grasp (Chan et
   * al. 2012; Mason and MacKenzie 2005).
   *
   * @param context The occurrence's context.
   * @param props The prop, the hand, the meeting, the outcome and the stages
   *   after.
   * @returns The part.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function give<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IGive<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const prop: string | undefined =
      props.prop ?? context.entry.holds[props.side];
    if (prop === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: props.side,
        reason: `the ${props.side} hand holds nothing to give`,
        fix: "pick the prop up with the giving hand first",
      });
    const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      props.side,
      prop,
    );
    const outcome: IAutoMovieMotionHumanCustody.IGive["outcome"] =
      props.outcome ?? "transfer";
    const contact: Instant = "contact" as Instant;
    const release: Instant = "release" as Instant;
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const overlap: number = defaulted(context, "handover.overlap", uses);
    if (
      outcome === "transfer" &&
      props.phases.at(release) - props.meeting.at < overlap - 1e-9
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "phases",
        value: props.phases.at(release) - props.meeting.at,
        feasible: {
          kind: "range",
          minimum: overlap,
          maximum: null,
          unit: "s",
        },
        reason:
          "the giver would open before the receiver's grip has held for the overlap",
        fix: "hold at the meeting at least the overlap before the release",
      });
    const goal: IAutoMovieMotionHumanEffectorGoal = {
      effector: { type: "hand", side: props.side, surface: "grip" },
      target: { type: "world", transform: frameOf(context, props.meeting) },
      align: "frame",
      track: "frozen",
    };
    const duration: number = props.phases.duration;
    const kept: boolean = outcome !== "transfer";
    const until: number = kept ? duration : props.phases.at(release);
    return merge([
      AutoMovieMotionHumanReach.arm(context, {
        phases: props.phases,
        side: props.side,
        stages: [
          outcome === "withdraw"
            ? { type: "goal", goal, at: contact }
            : { type: "goal", goal, at: contact, until: release },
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
              from: release,
            }),
          ]),
      part({
        contacts: [humanCustodyGrip(props.side, prop, 0, until / duration)],
        modifiers:
          props.orientation === "upright"
            ? [upright(context, held, "custody.give", 0, until)]
            : [],
        defaults: uses,
        attachments: kept
          ? [{ type: "hold", ...humanHeldHold(context, held), from: 0 }]
          : [],
      }),
    ]);
  }

  /**
   * Takes a prop a partner hands over at a shared meeting, the receiver's half
   * of a hand-over: the hand grips the prop's free site at the receiver's
   * contact frame and takes custody as the digits close.
   *
   * Use it in the receiver's law with the same meeting the giver's `give`
   * reads. To take a prop that lies still, use `AutoMovieMotionHumanGrip.on`.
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
   * Result: in a transfer, the grip (`AutoMovieMotionHumanGrip.on` with
   * `take`), whose hold continues past the action; in a withdraw, the arm's
   * reach short of the frame and back; in a decline, nothing.
   *
   * Refusals: `participant` (axis `meeting`) when this performer plays no role
   * of the meeting; `affordance` (axis `site`) when a prop is handed over with
   * no site named; the grip's and the reach's refusals.
   *
   * Variation: through the grip and the reach.
   *
   * @param context The occurrence's context.
   * @param props The prop, the site, the hand, the meeting, the outcome and the
   *   stages after.
   * @returns The part.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function receive<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IReceive<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const outcome: IAutoMovieMotionHumanCustody.IReceive["outcome"] =
      props.outcome ?? "transfer";
    if (outcome === "decline") return part({});
    const contact: Instant = "contact" as Instant;
    const frame: IAutoMovieRigidTransform = frameOf(context, props.meeting);
    if (outcome === "withdraw" || props.prop === undefined) {
      const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
      const short: number =
        outcome === "withdraw" ? defaulted(context, "place.setback", uses) : 0;
      return merge([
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
                    position: { x: 0, y: short, z: 0 },
                    rotation: IDENTITY.rotation,
                  },
                },
                align: "frame",
                track: "frozen",
              },
              at: contact,
            },
          ],
          back: "end" as Instant,
        }),
        part({ defaults: uses }),
      ]);
    }
    if (props.site === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "site",
        value: props.prop,
        reason: "a received prop needs the site the hand grips",
        fix: "name the prop's free site the receiving hand takes",
      });
    return AutoMovieMotionHumanGrip.on(context, {
      phases: props.phases,
      target: { type: "site", entity: props.prop, site: props.site },
      side: props.side,
      at: contact,
      take: true,
      ...(props.stages === undefined ? {} : { stages: props.stages }),
    });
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
   * Variation: through the reach.
   *
   * @param context The occurrence's context.
   * @param props The prop, the path, its frame, the hands and the orientation.
   * @returns The part.
   * @todo `recourse` and `upright` are not implemented: a move that gives
   *   either throws until their body lands.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function move<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IMove<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    if (props.recourse !== undefined || props.upright !== undefined)
      return pendingAuthoringMember(
        "AutoMovieMotionHumanCustody.move (recourse)",
        [context, props],
      );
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
    const duration: number = props.phases.duration;
    const stages: IAutoMovieMotionHumanReach.IStage<Instant>[] = props.path.map(
      (
        key: IAutoMovieMotionHumanCustody.IKey<Instant>,
      ): IAutoMovieMotionHumanReach.IStage<Instant> => ({
        type: "goal",
        goal: {
          effector: { type: "held", prop: props.prop },
          target: { type: "offset", of: props.frame, transform: key.pose },
          align: "frame",
          track: "live",
        },
        at: key.at,
      }),
    );
    return merge([
      AutoMovieMotionHumanReach.arm(context, {
        phases: props.phases,
        side: props.lead,
        stages,
      }),
      ...(props.support === undefined
        ? []
        : [
            AutoMovieMotionHumanGrip.on(context, {
              phases: props.phases,
              target: {
                type: "site",
                entity: props.prop,
                site: props.support.site,
              },
              side: props.support.side,
              freedom: props.support.freedom,
              at: props.support.from ?? first.at,
              ...(props.support.to === undefined
                ? {}
                : { release: props.support.to }),
            }),
          ]),
      part({
        contacts: [humanCustodyGrip(props.lead, props.prop, 0, 1)],
        modifiers:
          props.orientation === "upright"
            ? [upright(context, held, "custody.move", 0, duration)]
            : [],
        attachments: [
          { type: "hold", ...humanHeldHold(context, held), from: 0 },
        ],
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
   *   degrees, right-handed about +X; the hand and the prop turn together about
   *   the line, the axis point held where the wrist cannot meet the rotation;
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
   * Every move is minimum-jerk over the window. The digits keep the shape they
   * hold; the hold continues past the action with the offset the move left.
   *
   * Result: for a twist, a primitive on the arm from `from` to the action's
   * end; for a shift or a roll, a primitive keeping the arm still from `from`
   * to `to` only, so another part of the act may move the arm after the prop
   * has settled in the hand (a dribble reseating the ball on its palm); the
   * hand's grip window through the action, claiming no channel
   * (with the in-hand motion for a shift or a roll); a hold from the
   * action's end. A pass instead gives the receiving hand's grip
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
   * for a pass, `affordance` (axis `move.site`) for a site the giving hand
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
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function regrip<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.IRegrip<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      props.side,
      props.prop,
    );
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    const duration: number = props.phases.duration;
    if (!(to > from))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: to,
        feasible: {
          kind: "range",
          minimum: from,
          maximum: duration,
          unit: "s",
          open: "minimum",
        },
        reason: "a regrip needs a window that moves forward",
        fix: "end the move at an instant after it starts",
      });
    const move: IAutoMovieMotionHumanCustody.IRegripMove = props.move;
    const progress: (seconds: number) => number = (seconds: number): number =>
      (seconds - from) / (to - from);
    const arm: `${AutoMovieHumanSide}Arm` = `${props.side}Arm`;
    let goal: (seconds: number) => IAutoMovieHumanLimbGoal;
    let window: IAutoMovieMotionHumanContactWindow = humanCustodyGrip(
      props.side,
      props.prop,
      0,
      1,
    );
    if (move.type === "pass")
      return passed(context, props, held, move, { from, to });
    if (move.type === "twist") {
      if (Math.abs(move.angle) > FOREARM)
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
      const twisting: (p: number) => IAutoMovieHumanLimbGoal =
        humanRegripTwist(
          context,
          props.side,
          props.prop,
          move.axis,
          move.angle,
        );
      goal = (seconds: number): IAutoMovieHumanLimbGoal =>
        twisting(progress(seconds));
    } else {
      if ((move.site.entity ?? props.prop) !== props.prop)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "move.site",
          value: move.site.entity,
          feasible: { kind: "alternatives", values: [props.prop] },
          reason: "a regrip moves the hand to a site of the prop it holds",
          fix: "name a site of the held prop",
        });
      const still: IAutoMovieHumanLimbGoal = humanRegripStill(
        context,
        props.side,
      ).goal;
      const moving: (
        p: number,
      ) => IAutoMovieMotionHumanContactWindow.IInHandResult =
        humanRegripInHand(context, props.side, props.prop, {
          type: move.type,
          site: move.site.site,
        });
      goal = (): IAutoMovieHumanLimbGoal => still;
      window = {
        ...window,
        inHand: (
          share: number,
        ): IAutoMovieMotionHumanContactWindow.IInHandResult =>
          moving(progress(share * duration)),
      };
    }
    return part({
      primitives: [
        {
          channels: [arm],
          from,
          // A twist leaves the hand turned, so its arm goal holds to the end;
          // a shift or a roll moves the prop in a still hand only over its
          // window, and leaves the arm to the act's other parts after it (a
          // dribble reseating the ball on its palm between pushes).
          to: move.type === "twist" ? duration : to,
          write: (
            posture: IAutoMovieMotionHumanPosture,
            seconds: number,
          ): IAutoMovieMotionHumanPosture => ({
            ...posture,
            limbs: { ...posture.limbs, [arm]: goal(seconds) },
          }),
        },
      ],
      contacts: [window],
      attachments: [
        { type: "hold", ...humanHeldHold(context, held), from: 1 },
      ],
    });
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
   * - `velocity`: the release velocity itself, world metres per second;
   * - `rebound`: a push that bounces the prop once on `surface` (the floor under
   *   the release point when absent, taken as level) and brings it back to
   *   where the releasing hand holds it at `at`, the surface returning the
   *   prop's own restitution of its vertical speed.
   *
   * The prop leaves from where the hand displays it at the release, read on the
   * composed posture, and flies under gravity (9.81 m/s² down). A ball (a
   * portable prop whose one collider is a sphere) is aimed by its centre: a
   * `target` or `angle` names where the ball's centre goes, as a pass to a
   * chest or a shot through a ring states it; any other prop is aimed by its
   * own frame's origin. The launch record's point stays the origin.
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
   * is not above the bouncing surface.
   *
   * Variation: a target or angle aim's arrival scatters within its `tolerance`
   * (metres the arrival may miss; `contact.touch` when absent): the endpoint
   * spread of the thrower's skill for the throw's distance and twice the
   * tolerance (`AutoMovieMotionHumanVariation.accuracy`), drawn once per
   * occurrence as a bounded offset (`AutoMovieMotionHumanVariation.offset`, key
   * `custody.release`) and reported in the part's variations; the feasibility
   * of an angle is judged on the nominal target. A velocity or a rebound is
   * exact. The release point follows the arm's swing, whose coordination is the
   * reach's.
   *
   * Source: projectile motion under uniform gravity; a frictionless bounce with
   * a coefficient of restitution.
   *
   * @param context The occurrence's context.
   * @param props The phases, the prop, the hands, the release instant and the
   *   aim.
   * @returns The part.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function launch<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ILaunch<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const at: number = props.phases.at(props.at);
    const duration: number = props.phases.duration;
    // The hands take the prop at the entry, or from a rebound of the same act.
    const taken: number =
      props.from === undefined ? 0 : props.phases.at(props.from);
    if (props.from === undefined)
      props.sides.forEach((side: AutoMovieHumanSide): void => {
        motionHumanHeld(context, side, props.prop);
      });
    else if (!(taken < at))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "from",
        value: taken,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: at,
          unit: "s",
          open: "maximum",
        },
        reason: "the hands would release the prop before they take it",
        fix: "take the prop back at an instant before its release",
      });
    const aim: IAutoMovieMotionHumanCustody.IAim<Instant> = props.aim;
    if (aim.type === "target" && !(aim.seconds > 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "aim.seconds",
        value: aim.seconds,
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
    const back: number | undefined =
      aim.type === "rebound" ? props.phases.at(aim.at) : undefined;
    if (back !== undefined && !(back > at))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "aim.at",
        value: back,
        feasible: {
          kind: "range",
          minimum: at,
          maximum: duration,
          unit: "s",
          open: "minimum",
        },
        reason: "the hand would take the prop back before it is released",
        fix: "take the prop back at an instant after the release",
      });
    const restitution: number | undefined =
      aim.type === "rebound"
        ? context.prop(props.prop).prop.body?.restitution
        : undefined;
    if (aim.type === "rebound" && restitution === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: props.prop,
        reason: `${props.prop} declares no restitution to bounce back with`,
        fix: "give the prop's model a restitution, or launch it at a target",
      });
    const scattered: IScatter = scatter(context, props.prop, aim, at);
    // A ball (one sphere collider on a portable prop) flies and bounces as a
    // ball, spinning off the surface's friction, not as a sliding point.
    const sphere: IAutoMovieMotionPropLaunch.ISphere | undefined = sphered(
      context,
      props.prop,
    );
    return part({
      defaults: scattered.defaults,
      variations: scattered.variations,
      contacts: props.sides.map(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow =>
          humanCustodyGrip(side, props.prop, taken / duration, at / duration),
      ),
      attachments: [
        {
          type: "launch",
          prop: props.prop,
          seconds: at,
          resolve: (
            posture: IAutoMovieMotionHumanPrimitive.Reader,
          ): IAutoMovieMotionPropLaunch => {
            const frame: IAutoMovieRigidTransform =
              AutoMovieMotionHumanFrame.at(context, {
                target: { type: "held", prop: props.prop },
                seconds: at,
                before: posture,
              });
            const point: IAutoMovieVector3 = frame.position;
            // A ball aimed at a target or along an angle is aimed by its
            // centre, the point a pass, a shot or a catch states: the flight
            // carries no spin, so the centre's parabola is the origin's moved
            // by the same rotated offset, and the record keeps the origin.
            const aimed: IAutoMovieVector3 =
              sphere !== undefined &&
              (aim.type === "target" || aim.type === "angle")
                ? AutoMovieEngineVector3.add(
                    point,
                    AutoMovieEngineQuaternion.rotateVector(
                      frame.rotation,
                      sphere.centre,
                    ),
                  )
                : point;
            return {
              prop: props.prop,
              seconds: at,
              point,
              velocity: released(context, {
                prop: props.prop,
                aim,
                at,
                back,
                restitution,
                point: aimed,
                posture,
                shift: scattered.shift,
                ball:
                  sphere === undefined
                    ? undefined
                    : bounced(context, props.prop, sphere, frame),
              }),
              touching: props.sides,
              ...(sphere === undefined ? {} : { sphere }),
            };
          },
        },
        ...(back === undefined
          ? []
          : props.sides.map(
              (
                side: AutoMovieHumanSide,
              ): IAutoMovieMotionHumanAuthoringHold => ({
                type: "hold",
                side,
                prop: props.prop,
                from: back / duration,
              }),
            )),
      ],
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
   * Result: the launch record, read at `at` on the composed posture: the prop's
   * own frame there, and its velocity. It claims no channel.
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
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function loose<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ILoose<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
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
    const local = (
      axis: "from" | "to",
    ): IAutoMovieVector3 => {
      const point: IAutoMovieMotionHumanProp["points"][string] | undefined =
        reader.prop.points[props[axis]];
      if (point === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis,
          value: `${props.prop}.${props[axis]}`,
          feasible: {
            kind: "alternatives",
            values: Object.keys(reader.prop.points),
          },
          reason: `${props.prop} has no point named ${props[axis]}`,
          fix: "name points the loosed prop declares",
        });
      return point.point;
    };
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(local("to"), local("from")),
    );
    const at: number = props.phases.at(props.at);
    return part({
      attachments: [
        {
          type: "launch",
          prop: props.prop,
          seconds: at,
          resolve: (
            posture: IAutoMovieMotionHumanPrimitive.Reader,
          ): IAutoMovieMotionPropLaunch => {
            const frame: IAutoMovieRigidTransform = reader.frame(
              context.start + at,
            );
            const hand: IAutoMovieVector3 = AutoMovieMotionHumanFrame.sample(
              context,
              {
                target: { type: "link", link: `${props.side}Hand` },
                seconds: at,
                before: posture,
              },
            ).velocity;
            return {
              prop: props.prop,
              seconds: at,
              point: frame.position,
              rotation: frame.rotation,
              velocity: AutoMovieEngineVector3.add(
                hand,
                AutoMovieEngineVector3.scale(
                  AutoMovieEngineQuaternion.rotateVector(frame.rotation, along),
                  props.speed,
                ),
              ),
            };
          },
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
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function tool(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCustody.ITool,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const side: AutoMovieHumanSide | undefined =
      props.side ??
      SIDES.find(
        (s: AutoMovieHumanSide): boolean =>
          context.entry.holds[s] === props.prop,
      );
    if (side === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "prop",
        value: props.prop,
        reason: `no hand holds ${props.prop} to work with`,
        fix: "pick the tool up before working with it",
      });
    const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
      context,
      side,
      props.prop,
    );
    for (const site of [props.tip, props.from, props.edge])
      if (site !== undefined) humanHeldPoint(held, site);
    return part({
      attachments: [
        {
          type: "tool",
          prop: props.prop,
          side,
          tip: props.tip,
          ...(props.from === undefined ? {} : { from: props.from }),
          ...(props.edge === undefined ? {} : { edge: props.edge }),
        },
      ],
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

/* The peak torso angle with the handle at the waist and the shoulder, degrees. */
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
 * Both hands, in the order the entry's holds are searched.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["right", "left"];

/*
 * A prop's mass when neither it nor the caller states one, kilograms: a cup of
 * tea (provisional; the hand-over study's lightest object, Doehring et al.
 * 2020, weighed 0.09 kg).
 */
const MASS: number = 0.09;

/*
 * The forearm's whole pronation-supination arc, degrees: 80 each way of the
 * neutral (American Academy of Orthopaedic Surgeons 1965, Joint Motion).
 */
const FOREARM: number = 160;

/*
 * Gravity, world metres per second squared.
 */
const GRAVITY: IAutoMovieVector3 = { x: 0, y: -9.81, z: 0 };

/*
 * The identity frame.
 */
const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/*
 * A `contact`-stage modifier that keeps a held prop upright on a goal-led arm
 * over a window: the least turn of the hand about its grip that brings the
 * prop's +Y onto the world's up (`humanCustodyUpright`).
 */
function upright(
  context: IAutoMovieMotionHumanActionContext,
  held: IAutoMovieMotionHumanHeld.IHeld,
  name: string,
  from: number,
  to: number,
): IAutoMovieMotionHumanModifier {
  return {
    name,
    stage: "contact",
    channels: [`${held.side}Arm`],
    influence: { from, to, rise: 0, fall: 0, peak: 1 },
    write: (
      write: IAutoMovieMotionHumanModifier.IWrite,
    ): IAutoMovieMotionHumanPosture =>
      humanCustodyUprightPosture(
        context.body,
        held.side,
        write.posture,
        held.frame,
      ),
  };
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
): IAutoMovieMotionHumanAuthoring.IPart {
  const duration: number = props.phases.duration;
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
  const occupied: string | undefined = context.entry.holds[receiving];
  if (occupied !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "side",
      value: receiving,
      reason: `the ${receiving} hand already holds ${occupied}`,
      fix: "free the receiving hand before the pass",
    });
  const site: IAutoMovieVector3 = humanHeldPoint(
    held,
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
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  const overlap: number = defaulted(context, "handover.overlap", uses);
  const release: number = window.to + overlap;
  if (release > duration + 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: window.to,
      feasible: {
        kind: "range",
        minimum: window.from,
        maximum: duration - overlap,
        unit: "s",
        open: "minimum",
      },
      reason:
        "both hands could not hold for the overlap before the action ends",
      fix: "close the receiving grip at least the overlap before the end",
    });
  const arm: `${AutoMovieHumanSide}Arm` = `${props.side}Arm`;
  const turning: ((p: number) => IAutoMovieHumanLimbGoal) | undefined =
    move.turn === undefined
      ? undefined
      : humanRegripTwist(
          context,
          props.side,
          props.prop,
          move.site.site,
          move.turn,
        );
  return merge([
    AutoMovieMotionHumanGrip.on(context, {
      phases: props.phases,
      target: { type: "site", entity: props.prop, site: move.site.site },
      side: receiving,
      from: props.from,
      at: props.to,
      take: true,
    }),
    part({
      primitives: [
        ...(turning === undefined
          ? []
          : [
              {
                channels: [arm],
                from: window.from,
                to: release,
                write: (
                  posture: IAutoMovieMotionHumanPosture,
                  seconds: number,
                ): IAutoMovieMotionHumanPosture => ({
                  ...posture,
                  limbs: {
                    ...posture.limbs,
                    [arm]: turning(
                      (seconds - window.from) / (window.to - window.from),
                    ),
                  },
                }),
              },
            ]),
      ],
      contacts: [
        humanCustodyGrip(props.side, props.prop, 0, release / duration),
      ],
      defaults: uses,
    }),
  ]);
}

/*
 * A window of seconds since the action's start.
 */
interface IWindow {
  from: number;
  to: number;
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
 * the composed posture: a parabola through a target at a flight time or at a
 * release angle, a stated velocity, or a single bounce back into the hand.
 */
function released<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IReleased<Instant>,
): IAutoMovieVector3 {
  const aim: IAutoMovieMotionHumanCustody.IAim<Instant> = props.aim;
  switch (aim.type) {
    case "velocity":
      return { ...aim.velocity };
    case "target":
      return ballistic(
        props.point,
        shifted(
          AutoMovieMotionHumanFrame.at(context, {
            target: aim.target,
            seconds: props.at + aim.seconds,
          }).position,
          props.shift,
        ),
        aim.seconds,
      );
    case "angle": {
      const target: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
        target: aim.target,
        seconds: props.at,
      }).position;
      // Feasibility is judged on the nominal target, before the scatter, so
      // no seed decides a refusal; the scattered target is then solved, the
      // nominal one where the scatter leaves the release line's reach.
      const nominal: IAutoMovieVector3 | undefined = humanCustodyAngled(
        props.point,
        target,
        aim.elevation,
        -GRAVITY.y,
      );
      const velocity: IAutoMovieVector3 | undefined =
        nominal === undefined
          ? undefined
          : (humanCustodyAngled(
              props.point,
              shifted(target, props.shift),
              aim.elevation,
              -GRAVITY.y,
            ) ?? nominal);
      if (velocity === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "aim.elevation",
          value: aim.elevation,
          feasible: {
            kind: "range",
            minimum:
              (Math.atan2(
                target.y - props.point.y,
                Math.hypot(target.x - props.point.x, target.z - props.point.z),
              ) *
                180) /
              Math.PI,
            maximum: 90,
            unit: "degrees",
            open: "both",
          },
          reason: `no release speed at ${aim.elevation} degrees reaches the target`,
          fix: "release above the line from the release point to the target",
        });
      return velocity;
    }
    case "rebound": {
      const hand: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
        target: { type: "held", prop: props.prop },
        seconds: props.back!,
        before: props.posture,
      }).position;
      const floor: number = AutoMovieMotionHumanFrame.at(context, {
        target: aim.surface ?? { type: "surface", under: props.point },
        seconds: props.at,
      }).position.y;
      const velocity: IAutoMovieVector3 | undefined = humanCustodyRebound(
        props.point,
        hand,
        floor,
        props.back! - props.at,
        props.restitution!,
        -GRAVITY.y,
        props.ball,
      );
      if (velocity === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "aim.at",
          value: props.back!,
          reason:
            "the release point or the hand is not above the surface the prop bounces on",
          fix: "release and take the prop back above the surface",
        });
      return velocity;
    }
  }
}

/*
 * What `released` reads of a launch.
 */
interface IReleased<Instant extends string> {
  /** The prop. */
  prop: string;
  /** The aim. */
  aim: IAutoMovieMotionHumanCustody.IAim<Instant>;
  /** The release second. */
  at: number;
  /** A rebound's return second. */
  back: number | undefined;
  /** A rebounding prop's restitution. */
  restitution: number | undefined;
  /** The release point, world. */
  point: IAutoMovieVector3;
  /** The composed posture. */
  posture: IAutoMovieMotionHumanPrimitive.Reader;
  /** The arrival scatter of a target or angle aim. */
  shift: IAutoMovieVector3;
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
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
): IAutoMovieMotionPropLaunch.ISphere | undefined {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(prop);
  const shape:
    | NonNullable<IAutoMovieMotionHumanProp["shapes"]>[number]
    | undefined = reader.prop.shapes?.[0];
  if (
    reader.prop.shapes?.length !== 1 ||
    shape === undefined ||
    shape.kind !== "sphere" ||
    reader.prop.fixed === true ||
    reader.prop.worn !== undefined ||
    reader.prop.motion !== undefined
  )
    return undefined;
  const body: IAutoMovieMotionHumanProp["body"] = reader.prop.body;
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
function bounced(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
  sphere: IAutoMovieMotionPropLaunch.ISphere,
  frame: IAutoMovieRigidTransform,
): IHumanCustodyReboundBall {
  const body: IAutoMovieMotionHumanProp["body"] = context.prop(prop).prop.body;
  const centre: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    sphere.centre,
  );
  return {
    lift: sphere.radius - centre.y,
    friction:
      sphere.tangentialFriction === 0
        ? 0
        : (body?.kineticFriction ?? body?.friction ?? 0),
    gyration: body?.contact?.gyration ?? 2 / 5,
  };
}

/*
 * The release velocity whose parabola under gravity passes through `target`
 * `seconds` after leaving `point`.
 */
function ballistic(
  point: IAutoMovieVector3,
  target: IAutoMovieVector3,
  seconds: number,
): IAutoMovieVector3 {
  const t: number = seconds;
  return {
    x: (target.x - point.x - 0.5 * GRAVITY.x * t * t) / t,
    y: (target.y - point.y - 0.5 * GRAVITY.y * t * t) / t,
    z: (target.z - point.z - 0.5 * GRAVITY.z * t * t) / t,
  };
}

/*
 * A numeric default's value for this occurrence, its use recorded.
 */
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

/*
 * The fields of a part this owner fills; the rest are empty.
 */
interface IPartFields {
  primitives?: readonly IAutoMovieMotionHumanPrimitive[];
  modifiers?: readonly IAutoMovieMotionHumanModifier[];
  defaults?: readonly IAutoMovieMotionHumanDefault.IUse[];
  attachments?: readonly IAutoMovieMotionHumanAuthoring.IAttachment[];
  variations?: readonly IAutoMovieMotionHumanVariation.IUse[];
  contacts?: readonly IAutoMovieMotionHumanContactWindow[];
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
function scatter<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
  aim: IAutoMovieMotionHumanCustody.IAim<Instant>,
  at: number,
): IScatter {
  if (aim.type !== "target" && aim.type !== "angle")
    return { shift: ZERO, defaults: [], variations: [] };
  const defaults: IAutoMovieMotionHumanDefault.IUse[] = [];
  const tolerance: number =
    aim.tolerance ?? defaulted(context, "contact.touch", defaults);
  const target: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: aim.target,
    seconds: aim.type === "target" ? at + aim.seconds : at,
  }).position;
  const from: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "held", prop },
    seconds: 0,
  }).position;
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
    defaults,
    variations: [...accurate.uses, drawn.use],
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

/*
 * A part from the fields this owner fills.
 */
function part(fields: IPartFields): IAutoMovieMotionHumanAuthoring.IPart {
  return {
    primitives: fields.primitives ?? [],
    modifiers: fields.modifiers ?? [],
    events: [],
    claims: [],
    defaults: fields.defaults ?? [],
    leans: [],
    attachments: fields.attachments ?? [],
    ...(fields.variations === undefined
      ? {}
      : { variations: fields.variations }),
    ...(fields.contacts === undefined ? {} : { contacts: fields.contacts }),
  };
}

/*
 * One part holding every field of several, in order.
 */
function merge(
  parts: readonly IAutoMovieMotionHumanAuthoring.IPart[],
): IAutoMovieMotionHumanAuthoring.IPart {
  type Part = IAutoMovieMotionHumanAuthoring.IPart;
  return {
    primitives: parts.flatMap((p: Part): Part["primitives"] => p.primitives),
    modifiers: parts.flatMap((p: Part): Part["modifiers"] => p.modifiers),
    events: parts.flatMap((p: Part): Part["events"] => p.events),
    claims: parts.flatMap((p: Part): Part["claims"] => p.claims),
    defaults: parts.flatMap((p: Part): Part["defaults"] => p.defaults),
    leans: parts.flatMap((p: Part): Part["leans"] => p.leans),
    attachments: parts.flatMap((p: Part): Part["attachments"] => p.attachments),
    weapons: parts.flatMap(
      (p: Part): NonNullable<Part["weapons"]> => p.weapons ?? [],
    ),
    variations: parts.flatMap(
      (p: Part): NonNullable<Part["variations"]> => p.variations ?? [],
    ),
    cues: parts.flatMap((p: Part): NonNullable<Part["cues"]> => p.cues ?? []),
    contacts: parts.flatMap(
      (p: Part): NonNullable<Part["contacts"]> => p.contacts ?? [],
    ),
    limits: parts.flatMap(
      (p: Part): NonNullable<Part["limits"]> => p.limits ?? [],
    ),
    forces: parts.flatMap(
      (p: Part): NonNullable<Part["forces"]> => p.forces ?? [],
    ),
  };
}
