import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidSocket,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPropLaunch,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanArm } from "../compose/internal/AutoMovieMotionHumanArm";
import { AutoMovieMotionHumanArmPlannedData } from "../compose/internal/AutoMovieMotionHumanArmPlannedData";
import { motionHumanClearanceSubjects } from "../compose/internal/motionHumanClearanceSubjects";
import { AutoMovieMotionHumanBend } from "../compose/internal/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanHand } from "../compose/internal/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanReach as HumanReachCheck } from "../compose/internal/AutoMovieMotionHumanReach";
import { motionHumanReachCourse } from "../compose/internal/motionHumanReachCourse";
import { motionHumanReachVariation } from "../compose/internal/motionHumanReachVariation";
import { motionHumanStroke } from "../compose/internal/motionHumanStroke";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanFrame } from "../posture/internal/HumanFrame";
import { HumanHand } from "../posture/internal/HumanHand";
import { HumanTrunkPose } from "../compose/internal/HumanTrunkPose";
import { poseBones } from "../posture/internal/poseBones";
import { resolveHumanPosture } from "../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Moves a limb through goals, strokes and paths as one planned trajectory,
 * strikes at speed, redirects a reach, and measures a target against a limb's
 * reach.
 *
 * A goal stage is read as the end joint's goal at every second: the target
 * frame read live (a performer, the performer's own body) or once at the
 * stage's arrival (anything else), composed with the goal's offset, opposed to
 * the effector for a contact, with the hand surface, the held prop's point or
 * the sole point laid on it. Consecutive stages are joined by the minimum-jerk
 * blend of their goals (Flash and Hogan 1985), so the end joint arrives at and
 * leaves every held goal at rest and the rate matches at every join; a
 * `setback` and a `retreat` add a straight stretch along the approach before
 * the arrival and after the leave, timed as a daily reach at its peak speed
 * covers that stretch. An arm's whole course, from its entry angles through
 * the stages and back, is planned as one trajectory clear of the body
 * (`AutoMovieMotionHumanArmPlanned`). The middle joint bends to the side its
 * `elbow` or `knee` asks; an elbow left unnamed takes the place of least
 * strain. Each aimed move into a goal progresses as the performer's
 * submovements toward it (Meyer et al. 1988;
 * `AutoMovieMotionHumanVariation.submovements`, keyed `reach.<effector>`, the
 * goal's width its positional tolerance along the move, else the default
 * `contact.point` ball), and a goal with a positional tolerance takes an
 * instance draw of the performer's endpoint scatter along the move
 * (`AutoMovieMotionHumanVariation.accuracy`), its spread shrunk to fit inside
 * that tolerance (`AutoMovieMotionHumanVariation.offset`); every
 * goal is judged on its nominal place, so no refusal depends on the seed, and
 * the part reports each reading in `variations`. A goal beyond the limb
 * within its margin climbs the `recourse`
 * ladder, each rung tried in order where it can close the gap; a lean is not
 * claimed here but listed in the part's `leans` for
 * `AutoMovieMotionHumanAuthoring.act` to solve once. A goal on the performer's
 * own body moves with the posture the act gives it, so it climbs no ladder:
 * the arm's planner judges it on the posture beneath it.
 */
export namespace AutoMovieMotionHumanReach {
  /**
   * An arm moved through its stages as one trajectory: goals reached and
   * held, strokes repeated, paths traced, then back to rest at `back`, or left
   * at the last stage when `back` is absent (a lift, a take).
   *
   * The arm leaves its entry angles at `from` and arrives at the first goal
   * (or the start of its setback) by the first stage's `at`; a stage without
   * `until` is left as soon as it is reached, the last one too when the arm
   * returns. The returned arm takes its entry angles again by `back`. A hand
   * `shape` is formed over the reach by the same weight as the arm and held to
   * the end. The part's primitive writes the arm from `from` to `back` (the
   * action's end when absent), and the hand's when a shape is named.
   *
   * With `keep`, the subjects are laid on every goal the arm's planner reads,
   * placed where the performance has them at that second: a performer's
   * segments among the bodies it clears, an entity's shapes and the scene's
   * obstacles among what no human body carries. The whole trajectory then
   * keeps the planner's gap plus the kept `clearance` from them, going around
   * them where the straight course would pass through.
   *
   * Refuses with `reach` (axis `stages[i].goal.target`) when a goal lies
   * beyond what the recourse allows, with `feasible` the reachable distance
   * range from the shoulder; with `parameter` (axis `stages`) for an empty
   * list or stages out of clock order, and (axis `upright`) for an upright
   * instant before the last stage's leave; and with `participant` (axis
   * `subjects`) for a kept entity with no colliders the performance places.
   * The planner refuses a trajectory it cannot keep clear.
   *
   * @param context The occurrence's context.
   * @param props The phases, the arm, the stages, the bend, the recourse, the
   *   kept subjects and the instants.
   * @returns The part.
   */
  export function arm<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IArm<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return planArm(context, props, undefined);
  }

  /**
   * Both arms moved through their stages, in the order their goals depend on
   * each other: an arm whose goal lies on the other arm (a hand on the other
   * elbow) is fitted after that arm and rides it (`ICarry.on`); with no such
   * goal, each arm is planned as `arm` plans it. Where each arm's goal lies on
   * the other (crossed arms), the left is fitted first, reading the right arm
   * as the posture so far holds it, and the right rides the left.
   *
   * Refuses as `arm` does for each arm (axes under `left.` and `right.`), and
   * with `parameter` (axis `left.side` or `right.side`) for an arm named on
   * the wrong side.
   *
   * @param context The occurrence's context.
   * @param props The two arms.
   * @returns The part, both arms' primitives and leans together.
   */
  export function both<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IBoth<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    for (const side of ["left", "right"] as const)
      if (props[side].side !== side)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${side}.side`,
          value: props[side].side,
          feasible: { kind: "alternatives", values: [side] },
          reason: `the ${side} arm's props name the ${props[side].side} arm`,
          fix: `name the ${side} arm under ${side}`,
        });
    const leftRides: AutoMovieHumanoidBone | undefined = ridden(
      context,
      props.left,
      "right",
    );
    const rightRides: AutoMovieHumanoidBone | undefined = ridden(
      context,
      props.right,
      "left",
    );
    // The arm riding the other is fitted after it; on a cycle the left goes
    // first, reading the right as the posture so far holds it.
    const left: IAutoMovieMotionHumanAuthoring.IPart = prefixed(
      "left.",
      (): IAutoMovieMotionHumanAuthoring.IPart =>
        planArm(
          context,
          props.left,
          rightRides !== undefined ? undefined : leftRides,
        ),
    );
    const right: IAutoMovieMotionHumanAuthoring.IPart = prefixed(
      "right.",
      (): IAutoMovieMotionHumanAuthoring.IPart =>
        planArm(context, props.right, rightRides),
    );
    return merge([left, right]);
  }

  /**
   * The hand less strained by a goal: each hand's elbow placed where it
   * strains least for the goal's wrist (`AutoMovieMotionHumanBend.solve`), and
   * the hand of the lesser strain chosen. Where neither hand reaches, the one
   * with the larger slack (`measure`); on an exact tie, the hand on the
   * target's side of the body's heading.
   *
   * @param context The occurrence's context.
   * @param props The goal and the second.
   * @returns The side.
   */
  export function side(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.ISide,
  ): AutoMovieHumanSide {
    const seconds: number = props.seconds ?? 0;
    const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
    function strain(side: AutoMovieHumanSide): number {
      const goal: IAutoMovieHumanLimbGoal = motionHumanReachCourse.arm(
        context,
        {
          side,
          goal: sided(props.goal, side),
          shape: "relaxed",
          opening: seconds,
          contact: seconds,
          back: 0,
          uses: [],
          variations: [],
        },
      )(posture, seconds);
      const request: Parameters<typeof AutoMovieMotionHumanBend.solve>[0] = {
        body: context.body,
        posture,
        side,
        point: goal.point,
        ...(goal.rotation === undefined ? {} : { rotation: goal.rotation }),
      };
      try {
        return AutoMovieMotionHumanBend.strain(
          request,
          AutoMovieMotionHumanBend.solve(request),
        );
      } catch {
        return Infinity;
      }
    }
    const left: number = strain("left");
    const right: number = strain("right");
    if (left < right) return "left";
    if (right < left) return "right";
    if (left === Infinity) {
      const target: IAutoMovieMotionFrameTarget = props.goal.target;
      const slack: Record<AutoMovieHumanSide, number> = {
        left: measure(context, { limb: "leftArm", side: "left", target, seconds })
          .slack,
        right: measure(context, {
          limb: "rightArm",
          side: "right",
          target,
          seconds,
        }).slack,
      };
      if (slack.left !== slack.right)
        return slack.left > slack.right ? "left" : "right";
    }
    // The body's left is its heading's +X in the floor frame.
    const point: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
      target: props.goal.target,
      seconds,
    }).position;
    return HumanFrame.local({ origin: posture.root, yaw: posture.yaw }, point)
      .x >= 0
      ? "left"
      : "right";
  }

  /**
   * A leg moved through its stages (a kick, a step onto a rung, a knee to a
   * pad), planned as `arm` is, the knee bent as `knee` asks.
   *
   * The ankle leaves its entry placement, held in the performer's floor frame,
   * at `from`; the stages are joined as `arm` joins them, and the leg is back
   * on its entry placement by `back`. The leg is solved by its inverse
   * kinematics at every second, with no trajectory planner: a leg's course
   * crosses no body of its own the way an arm's does.
   *
   * Refuses as `arm` does, with `parameter` (axis `knee`) for a bend other
   * than a pole (the presets and rules place an elbow),
   * and with `base` (axis `side`) when that leg bears the body's only support.
   *
   * @param context The occurrence's context.
   * @param props The phases, the leg, the stages, the bend and the instants.
   * @returns The part.
   */
  export function leg<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.ILeg<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const foot: string = `${props.side}Foot`;
    if (
      context.entry.supports.length !== 0 &&
      context.entry.supports.every(
        (support: { part: string }): boolean => support.part === foot,
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "side",
        value: props.side,
        reason: `the ${props.side} leg bears the body's only support, so it cannot leave it to reach`,
        fix: "shift the weight onto another support first, or reach with the other leg",
      });
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
    const course: ICourse = stages(context, props, props.side, "leg", "relaxed", context.entry.feet[props.side].ankle, uses, variations, (goal) =>
      motionHumanReachCourse.leg(context, {
        ...goal,
        ...(props.knee === undefined ? {} : { bend: props.knee }),
      }),
    );
    return {
      primitives: [
        direct(
          context,
          `${props.side}Leg`,
          origin(context, "leg", props.side),
          course,
          props.phases.duration,
        ),
      ],
      modifiers: [],
      events: shared(course, props.phases.duration),
      claims: [],
      defaults: uses,
      leans: [],
      attachments: [],
      variations,
    };
  }

  /**
   * A strike: a goal met at a speed along `through` (a boundary velocity at
   * contact, Putnam 1993), followed through past the contact, the contact
   * event at the decisive instant.
   *
   * The limb leaves its entry placement at `from` for a wind-up point behind
   * the contact along `through`, then the effector runs the line through the
   * contact with its speed rising as a minimum-jerk profile from rest to the
   * contact speed, exactly at the contact point at `at`, and falling the same
   * way to rest `follow` metres past it, and the limb is back by `to`. The
   * acceleration takes the shorter of half the time from `from` to `at` and
   * the time the effector's travel to the target allows at that speed, so the
   * wind-up lies `speed` times half that time behind the contact. The limb's
   * three channels are recruited proximal to distal as the performer's skill
   * recruits a chain (`AutoMovieMotionHumanVariation.coordination`; Putnam
   * 1993: frozen distal segments for a novice, released ones for an elite):
   * the effector's path takes the first channel's gain of its rise and leaves
   * rest at its onset, within half its way to the wind-up; the middle joint
   * swivels from `windup.bend` toward the contact's bend from the second
   * channel's onset by its gain's share of that excursion; the end turns from
   * `windup.rotation` toward the goal's attitude from the third channel's
   * onset by its gain's share, the effector point kept on the path. Without a
   * `windup`, the bend and the attitude stay the contact's, and only the
   * path's gain applies. The contact's instant and speed stay as given; the
   * pelvis and the trunk are Trunk's. With
   * `impact`, the strike lands past its peak as measured strikes do: the
   * effector runs one minimum-jerk unit whose speed peaks at `speed / impact`
   * before the contact and has fallen to `speed` at it, the unit's rest of
   * the way being the follow-through, so the unit's length and time follow
   * from the follow-through and the share alone. With a
   * `release` drive, the speed is that prop's launch speed at `at`. The limb is
   * solved by its inverse kinematics at every second, as a strike's path is
   * its own; the part emits `contact` at `at`.
   *
   * Refuses as `arm` does, with `parameter` (axis `drive.speed`) for a stated
   * speed that is not positive; (axis
   * `follow`) for a follow-through that does not end before `to`, or is not
   * positive with an `impact`; (axis `impact`) for a share outside (0, 1];
   * (axis `from`) for instants out of order or a run toward the contact that
   * would start before `from`; and with `affordance` (axis `drive`) for a
   * released prop with no launch at `at`.
   *
   * @param context The occurrence's context.
   * @param props The phases, the limb, the goal, the speed, the direction, the
   *   follow-through and the instants.
   * @returns The part.
   */
  export function strike<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IStrike<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const from: number = props.phases.at(props.from);
    const at: number = props.phases.at(props.at);
    const to: number = props.phases.at(props.to);
    if (!(from < at && at < to))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "from",
        value: `${props.from} ${props.at} ${props.to}`,
        reason: `a strike needs its start, contact and return in that order (${from}, ${at}, ${to} s)`,
        fix: "name instants with from before at and at before to",
      });
    const speed: number = strikeSpeed(context, props, at);
    const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
    const read: motionHumanReachCourse.Read = (
      arm ? motionHumanReachCourse.arm : motionHumanReachCourse.leg
    )(context, {
      side: props.side,
      goal: props.goal,
      shape: "relaxed",
      opening: at,
      contact: at,
      back: 0,
      uses,
      variations,
      // With no bend named, the middle joint bends toward where the posture
      // so far holds it: the bend the limb has at `from`.
      bend: props.bend ?? {
        type: "pole",
        target: {
          type: "link",
          link: arm ? `${props.side}LowerArm` : `${props.side}LowerLeg`,
        },
      },
    });
    const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      { target: props.goal.target, seconds: at },
    );
    const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, props.through),
    );
    const travel: number = measure(context, {
      limb: props.limb,
      side: props.side,
      target: props.goal.target,
      seconds: at,
      effector: props.goal.effector,
    }).travel;
    // The limb's three channels recruited proximal to distal as the
    // performer's skill recruits them (Putnam 1993): the effector's path, the
    // middle joint's swivel and the end's attitude, each with its own onset
    // and share of its excursion; the contact's instant and speed unchanged.
    const coordinated: IAutoMovieMotionHumanVariation.ICoordinated =
      AutoMovieMotionHumanVariation.coordination(context, {
        segments: CHANNELS,
        seconds: at - from,
      });
    variations.push(...coordinated.uses);
    const windupRead: motionHumanReachCourse.Read | undefined =
      props.windup?.bend === undefined
        ? undefined
        : (arm ? motionHumanReachCourse.arm : motionHumanReachCourse.leg)(
            context,
            {
              side: props.side,
              goal: props.goal,
              shape: "relaxed",
              opening: at,
              contact: at,
              back: 0,
              uses,
              variations,
              bend: props.windup.bend,
            },
          );
    function staged(channel: 1 | 2, seconds: number): number {
      const onset: number = from + (coordinated.onsets[channel] ?? 0);
      return (
        (coordinated.gains[channel] ?? 1) *
        AutoMovieEngineMotionSampling.minimumJerkShare(
          (seconds - onset) / Math.max(at - onset, 1e-9),
        )
      );
    }
    const profile: IStrikeProfile =
      props.impact === undefined
        ? peaked(
            speed,
            Math.min((at - from) / 2, travel / speed) *
              (coordinated.gains[0] ?? 1),
            props.follow,
          )
        : landed(speed, props.impact, props.follow);
    const windup: number = at - profile.before;
    const through: number = at + profile.after;
    if (!(through < to))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "follow",
        value: props.follow,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: (props.follow * (to - at)) / profile.after,
          unit: "m",
        },
        reason: `the follow-through of ${props.follow} m ends ${profile.after} s after the contact, past the return at ${to} s`,
        fix: "shorten the follow-through, or move the return later",
      });
    if (!(windup > from))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "from",
        value: props.from,
        feasible: {
          kind: "range",
          minimum: -Infinity,
          maximum: windup,
          unit: "s",
        },
        reason: `the strike's run toward the contact starts ${profile.before} s before it, at ${windup} s, not after the strike opens at ${from} s`,
        fix: "open the strike earlier, or shorten the follow-through",
      });
    function along(seconds: number): number {
      return profile.along(seconds - at);
    }
    const course: ICourse = {
      read: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieHumanLimbGoal => {
        const goal: IAutoMovieHumanLimbGoal = read(posture, seconds);
        const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          direction,
          along(seconds),
        );
        // The middle joint swivels from its wind-up bend toward the
        // contact's by its channel's share, a hint the fit bends toward.
        const bend: IAutoMovieVector3 =
          windupRead === undefined
            ? goal.bend
            : AutoMovieEngineVector3.lerp(
                windupRead(posture, seconds).bend,
                goal.bend,
                staged(1, seconds),
              );
        // The end turns from its wind-up attitude toward the contact's by its
        // channel's share, the effector point kept on the path, so the
        // contact's place and speed hold.
        const rotation: IAutoMovieQuaternion | undefined =
          props.windup?.rotation === undefined || goal.rotation === undefined
            ? goal.rotation
            : AutoMovieEngineQuaternion.slerp(
                props.windup.rotation,
                goal.rotation,
                staged(2, seconds),
              );
        const contact: IAutoMovieVector3 = goal.contact ?? ORIGIN;
        const surface: IAutoMovieVector3 =
          goal.rotation === undefined
            ? goal.point
            : AutoMovieEngineVector3.add(
                goal.point,
                AutoMovieEngineQuaternion.rotateVector(goal.rotation, contact),
              );
        const wrist: IAutoMovieVector3 =
          rotation === undefined
            ? goal.point
            : AutoMovieEngineVector3.subtract(
                surface,
                AutoMovieEngineQuaternion.rotateVector(rotation, contact),
              );
        const { elbow: _rule, ...hinted } = goal;
        return {
          ...(windupRead === undefined ? goal : hinted),
          point: AutoMovieEngineVector3.add(wrist, shift),
          bend: AutoMovieEngineVector3.add(bend, shift),
          ...(rotation === undefined ? {} : { rotation }),
        };
      },
      // The path's onset in the chain, within the first half of its way to
      // the wind-up so it still leaves rest before it.
      start:
        from + Math.min(coordinated.onsets[0] ?? 0, (windup - from) / 2),
      ready: windup,
      relax: through,
      end: to,
    };
    return {
      primitives: [
        direct(
          context,
          props.limb,
          origin(context, arm ? "arm" : "leg", props.side),
          course,
          props.phases.duration,
        ),
      ],
      modifiers: [],
      events: [{ name: "contact", share: at / props.phases.duration }],
      claims: [],
      defaults: uses,
      leans: [],
      attachments: [],
      variations,
    };
  }

  /**
   * A reach redirected to a new target at an instant: a minimum-jerk
   * submovement from the old target to the new added to the ongoing path on
   * the same clock (Flash and Henis 1991), a `reach`-stage modifier.
   *
   * The old target is where the limb's effector point stands at `at` on the
   * posture so far: its goal's contact point, or the wrist or ankle the
   * posture places there. The submovement carries the limb's goal by the step
   * from there to the new target, minimum-jerk over `time` from `at`, and keeps
   * it to the action's end; with no `time`, the minimum-jerk time a daily
   * reach takes over that step at its peak speed (1.875 times the step over
   * the peak). The modifier, named `reach.redirect` with its limb and instant,
   * writes the limb's channel.
   *
   * @param context The occurrence's context.
   * @param props The phases, the limb, the new target, the instant and the time.
   * @returns The part.
   */
  export function redirect<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IRedirect<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const at: number = props.phases.at(props.at);
    const duration: number = props.phases.duration;
    let step: IAutoMovieVector3 | undefined;
    let time: number = props.time ?? 0;
    function prepared(before: IAutoMovieMotionHumanPrimitive.Reader): IAutoMovieVector3 {
      if (step !== undefined) return step;
      const posture: IAutoMovieMotionHumanPosture = before(at);
      const old: IAutoMovieVector3 = effectorPoint(
        context,
        posture,
        props.limb,
        props.side,
      );
      const goal: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
        target: props.target,
        seconds: at,
        before: (seconds: number): IAutoMovieMotionHumanPosture =>
          before(seconds),
      }).position;
      step = AutoMovieEngineVector3.subtract(goal, old);
      if (props.time === undefined)
        time =
          (1.875 * AutoMovieEngineVector3.length(step)) /
          AutoMovieMotionHumanArmPlannedData.PEAK;
      return step;
    }
    const modifier: IAutoMovieMotionHumanModifier = {
      name: `reach.redirect ${props.limb} ${props.at}`,
      stage: "reach",
      channels: [props.limb],
      influence: { from: at, to: duration, rise: 0, fall: 0, peak: 1 },
      prepare: (prepare: IAutoMovieMotionHumanModifier.IPrepare): void => {
        prepared(prepare.before);
      },
      write: (
        write: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture => {
        const delta: IAutoMovieVector3 = prepared(write.before);
        const share: number =
          time <= 0
            ? 1
            : AutoMovieEngineMotionSampling.minimumJerkShare(
                (write.seconds - at) / time,
              );
        if (share <= 0) return write.posture;
        const goal: IAutoMovieHumanLimbGoal = limbGoal(
          context,
          write.posture,
          props.limb,
          props.side,
        );
        const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          delta,
          share,
        );
        return {
          ...write.posture,
          limbs: {
            ...write.posture.limbs,
            [props.limb]: {
              ...goal,
              point: AutoMovieEngineVector3.add(goal.point, shift),
              bend: AutoMovieEngineVector3.add(goal.bend, shift),
            },
          },
        };
      },
    };
    return {
      primitives: [],
      modifiers: [modifier],
      events: [],
      claims: [],
      defaults: [],
      leans: [],
      attachments: [],
    };
  }

  /**
   * How far a target is from a limb's reach at a second, before any posing:
   * the distance from the shoulder or hip, the reach within the margin, the
   * slack, and the lean or step that would close a negative slack.
   *
   * The root is the shoulder or hip joint on the entry posture and the target
   * the frame's origin at the second. The reach is the limb's two segments as
   * far apart as the margin lets them be (a share of their length, or the
   * middle joint flexed at least the margin's least, by the law of cosines),
   * plus the effector's own distance from the end joint (the hand surface or
   * the held point from the wrist, the sole point from the ankle). The lean is
   * the least forward pitch of the trunk about the hips (`HumanTrunkPose.tip`)
   * that brings the target within that reach, up to the defaults' `reach.lean`;
   * where that is not enough, the lean is that limit and the step the slack
   * left there. A leg leans nothing: its step is the whole shortfall. The
   * travel is the effector's straight-line distance from where the entry
   * posture holds it to the target.
   *
   * @param context The occurrence's context.
   * @param props The limb, the target, the second and the margin.
   * @returns The measurement, metres and degrees.
   */
  export function measure(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IMeasure,
  ): IAutoMovieMotionHumanReach.IMeasured {
    return measured(context, props, []);
  }
}

/*
 * A limb's goal course over the action and the four instants of its weight:
 * leaving the entry (`start`), on the course (`ready`), leaving it (`relax`)
 * and back on the entry (`end`, absent for a limb that stays).
 */
interface ICourse {
  read: motionHumanReachCourse.Read;
  start: number;
  ready: number;
  relax: number;
  end?: number;

  /*
   * The progress of the move from the entry onto the course; minimum-jerk
   * when absent.
   */
  rise?: (share: number) => number;

  /*
   * The events the course's strokes emit, in seconds since the action's
   * start; none when absent.
   */
  events?: readonly { name: string; seconds: number }[];

  /*
   * The contact windows the course's traced paths open on a surface; none
   * when absent.
   */
  contacts?: readonly IAutoMovieMotionHumanContactWindow[];

  /*
   * The course's traced paths, each judged for reach at prepare.
   */
  traces?: readonly ITraced[];
}

/*
 * A trace stage as the reach judges it: its index, its frame, its effector,
 * its opening second, and the path's points at the smallest and the largest
 * size a pass can be drawn at, `count` per size.
 */
interface ITraced {
  index: number;
  frame: IAutoMovieMotionFrameTarget;
  effector: IAutoMovieMotionHumanEffector;
  at: number;
  points: readonly IAutoMovieVector3[];
  count: number;
}

/*
 * The channels a strike stages proximal to distal (Putnam 1993): the
 * effector's path, the middle joint's swivel and the end's attitude. The
 * pelvis and the trunk are Trunk's, so only the limb's three are staged here.
 */
const CHANNELS: number = 3;

/*
 * No offset.
 */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * The goal stages of an arm or a leg as one course: validated in clock order,
 * each goal stage read with its setback before and its retreat after.
 */
function stages(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<
    IAutoMovieMotionHumanReach.IArm<string>,
    "phases" | "stages" | "from" | "back"
  >,
  side: AutoMovieHumanSide,
  limb: "arm" | "leg",
  shape: IAutoMovieMotionHumanHand.Shape,
  entry: IAutoMovieVector3,
  uses: IAutoMovieMotionHumanDefault.IUse[],
  variations: IAutoMovieMotionHumanVariation.IUse[],
  reader: (
    goal: Omit<motionHumanReachCourse.IGoal, "bend">,
  ) => motionHumanReachCourse.Read,
): ICourse {
  const phases: IAutoMovieMotionHumanPhases<string> = props.phases;
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  if (props.stages.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stages",
      value: [],
      reason: "a reach needs at least one stage to move through",
      fix: "list the goals the limb reaches, in clock order",
    });
  const start: number = props.from === undefined ? 0 : phases.at(props.from);
  const back: number | undefined =
    props.back === undefined ? undefined : phases.at(props.back);
  const holds: motionHumanReachCourse.IHold[] = [];
  let previous: number = start;
  let effector: IAutoMovieMotionHumanEffector | undefined;
  const events: { name: string; seconds: number }[] = [];
  const contacts: IAutoMovieMotionHumanContactWindow[] = [];
  const traces: ITraced[] = [];
  props.stages.forEach(
    (stage: IAutoMovieMotionHumanReach.Stage<string>, i: number): void => {
      if (stage.type === "stroke") {
        if (limb === "leg")
          pendingAuthoringMember(
            "AutoMovieMotionHumanReach leg stroke stage",
            "L30",
            [context, stage],
          );
        const at: number = phases.at(stage.at);
        const until: number = phases.at(stage.until);
        const last: boolean = i === props.stages.length - 1;
        const next: number = last
          ? (back ?? phases.duration)
          : phases.at(props.stages[i + 1]!.at);
        if (!(previous < at && at < until && (until < next || (last && back === undefined))))
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "stages",
            value: `${i}: ${stage.at}-${stage.until}`,
            reason: `stroke stage ${i} is out of clock order: it runs from ${at} s to ${until} s, after ${previous} s and before ${next} s`,
            fix: "list the stages in clock order, each started after the one before is left",
          });
        const stroked: motionHumanStroke.IStroked = motionHumanStroke.arm(
          context,
          {
            stroke: stage.stroke,
            ...((stage.effector ?? effector) === undefined
              ? {}
              : { effector: (stage.effector ?? effector)! }),
            count: stage.count,
            at,
            until,
            ...(stage.events === undefined ? {} : { events: stage.events }),
            ...(stage.envelope === undefined ? {} : { envelope: stage.envelope }),
            ...(holds.length === 0 ? {} : { base: holds.at(-1)!.read }),
            reader: (goal: IAutoMovieMotionHumanEffectorGoal) =>
              reader({
                side,
                goal,
                shape,
                opening: at,
                contact: at,
                back: 0,
                uses,
                variations,
              }),
          },
        );
        holds.push(stroked.hold);
        events.push(...stroked.events);
        variations.push(...stroked.variations);
        previous = until;
        return;
      }
      if (stage.type === "trace") {
        const at: number = phases.at(stage.at);
        const until: number = phases.at(stage.until);
        const last: boolean = i === props.stages.length - 1;
        const next: number = last
          ? (back ?? phases.duration)
          : phases.at(props.stages[i + 1]!.at);
        if (!(previous < at && at < until && (until < next || (last && back === undefined))))
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "stages",
            value: `${i}: ${stage.at}-${stage.until}`,
            reason: `trace stage ${i} is out of clock order: it runs from ${at} s to ${until} s, after ${previous} s and before ${next} s`,
            fix: "list the stages in clock order, each started after the one before is left",
          });
        const tracer: IAutoMovieMotionHumanEffector | undefined =
          stage.effector ?? effector;
        if (tracer === undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `stages[${i}].effector`,
            value: "trace",
            reason: `trace stage ${i} names no point that traces, and no goal stage before it names one`,
            fix: "name the effector on the trace stage, or bring the effector onto the path's start with a goal stage first",
          });
        const traced: motionHumanTrace.ITimed = motionHumanTrace.timed(context, {
          path: stage.path,
          frame: stage.frame,
          from: at,
          to: until,
          axis: `stages[${i}].until`,
          label: stage.until,
          uses,
        });
        if (traced.size.use !== undefined) variations.push(traced.size.use);
        const first: IAutoMovieVector3 = traced.points[0]!;
        // The effector held on the path's first point the way a goal holds
        // it, then carried rigidly along the path in the frame: the path lies
        // in the frame, so every point of it turns the effector as the first
        // point does, and the goal's point and bend move by the path's step.
        const onset: motionHumanReachCourse.Read = reader({
          side,
          goal: {
            effector: tracer,
            target: {
              type: "offset",
              of: stage.frame,
              transform: {
                position: first,
                rotation: AutoMovieEngineQuaternion.identity(),
              },
            },
            ...(stage.contact === undefined ? {} : { freedom: stage.contact }),
          },
          shape,
          opening: at,
          contact: at,
          back: 0,
          uses,
          variations,
        });
        const live: boolean = motionHumanReachCourse.live(context, stage.frame);
        holds.push({
          from: at,
          to: until,
          read: (
            now: IAutoMovieMotionHumanPosture,
            seconds: number,
          ): IAutoMovieHumanLimbGoal => {
            const goal: IAutoMovieHumanLimbGoal = onset(now, seconds);
            const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
              context,
              {
                target: stage.frame,
                seconds: live ? seconds : at,
                before: (): IAutoMovieMotionHumanPosture => now,
              },
            );
            const shift: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
              frame.rotation,
              AutoMovieEngineVector3.subtract(traced.local(seconds), first),
            );
            return {
              ...goal,
              point: AutoMovieEngineVector3.add(goal.point, shift),
              bend: AutoMovieEngineVector3.add(goal.bend, shift),
            };
          },
        });
        if (stage.contact !== undefined)
          contacts.push(
            ...motionHumanTrace.contacts(
              stage.frame,
              limb === "arm" ? `${side}Hand` : `${side}Foot`,
              motionHumanTrace.surfaces(traced, at, until),
              phases.duration,
            ),
          );
        traces.push({
          index: i,
          frame: stage.frame,
          effector: tracer,
          at,
          points: motionHumanTrace.extremes(traced),
          count: traced.points.length,
        });
        effector = tracer;
        previous = until;
        return;
      }
      if (stage.type !== "goal") return;
      const at: number = phases.at(stage.at);
      const until: number =
        stage.until === undefined
          ? i === props.stages.length - 1 && back === undefined
            ? phases.duration
            : at
          : phases.at(stage.until);
      const last: boolean = i === props.stages.length - 1;
      const next: number = last
        ? (back ?? phases.duration)
        : phases.at(props.stages[i + 1]!.at);
      // Each stage is reached after the one before is left, and left before
      // the next is reached or the limb is back; a last stage the limb stays
      // on holds to the action's end.
      const ordered: boolean =
        previous < at &&
        at <= until &&
        (until < next || (last && back === undefined));
      if (!ordered)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "stages",
          value: `${i}: ${stage.at}${stage.until === undefined ? "" : `-${stage.until}`}`,
          reason: `stage ${i} is out of clock order: it is reached at ${at} s and left at ${until} s, after ${previous} s and before ${next} s`,
          fix: "list the stages in clock order, each reached after the one before is left",
        });
      effector = stage.goal.effector;
      const goal: Omit<motionHumanReachCourse.IGoal, "bend" | "back"> = {
        side,
        goal: stage.goal,
        shape,
        opening: at,
        contact: at,
        uses,
        variations,
      };
      const setback: number = stage.goal.setback ?? 0;
      if (setback > 0) {
        const lead: number = Math.min(straight(setback), (at - previous) / 2);
        holds.push({
          from: at - lead,
          to: at - lead,
          read: reader({ ...goal, back: setback }),
        });
      }
      // The aimed move into the goal and its endpoint vary with the
      // performer, judged from where the course stands before it on the
      // entry posture; the goal itself was judged on its nominal place.
      const nominal: motionHumanReachCourse.Read = reader({ ...goal, back: 0 });
      const before: IAutoMovieVector3 =
        holds.length === 0
          ? entry
          : holds[holds.length - 1]!.read(posture, holds[holds.length - 1]!.to)
              .point;
      const arrival: IAutoMovieVector3 = nominal(posture, at).point;
      const rotation: IAutoMovieQuaternion = AutoMovieMotionHumanFrame.at(
        context,
        { target: stage.goal.target, seconds: at },
      ).rotation;
      const shift: IAutoMovieVector3 = motionHumanReachVariation.scatter(
        context,
        {
          goal: stage.goal,
          rotation,
          from: before,
          to: arrival,
          channel: `${side}/${i}`,
          variations,
        },
      );
      const progress: (share: number) => number =
        motionHumanReachVariation.aimed(context, {
          goal: stage.goal,
          rotation,
          from: before,
          to: arrival,
          seconds:
            at - (holds.length === 0 ? start : holds[holds.length - 1]!.to),
          uses,
          variations,
        });
      holds.push({
        from: at,
        to: until,
        read: (
          now: IAutoMovieMotionHumanPosture,
          seconds: number,
        ): IAutoMovieHumanLimbGoal => {
          const placed: IAutoMovieHumanLimbGoal = nominal(now, seconds);
          return {
            ...placed,
            point: AutoMovieEngineVector3.add(placed.point, shift),
            bend: AutoMovieEngineVector3.add(placed.bend, shift),
          };
        },
        progress,
      });
      const retreat: number = stage.goal.retreat ?? 0;
      if (retreat > 0 && until < next) {
        const lag: number = Math.min(straight(retreat), (next - until) / 2);
        holds.push({
          from: until + lag,
          to: until + lag,
          read: reader({ ...goal, back: retreat }),
        });
      }
      previous = holds[holds.length - 1]!.to;
    },
  );
  const first: motionHumanReachCourse.IHold = holds[0]!;
  return {
    read: motionHumanReachCourse.course(holds),
    start,
    ready: first.from,
    relax: back === undefined ? phases.duration : holds[holds.length - 1]!.to,
    ...(back === undefined ? {} : { end: back }),
    ...(first.progress === undefined ? {} : { rise: first.progress }),
    events,
    contacts,
    traces,
  };
}

/*
 * A course's stroke events as shares of the action's duration.
 */
function shared(
  course: ICourse,
  duration: number,
): IAutoMovieMotionEvent[] {
  return (course.events ?? []).map(
    (event: { name: string; seconds: number }): IAutoMovieMotionEvent => ({
      name: event.name,
      share: event.seconds / duration,
    }),
  );
}

/*
 * The minimum-jerk time a daily reach takes over a straight stretch at its
 * peak speed: 1.875 times the stretch over the peak.
 */
function straight(metres: number): number {
  return (1.875 * metres) / AutoMovieMotionHumanArmPlannedData.PEAK;
}

/*
 * An arm's part: its stages as one planned trajectory from the entry angles,
 * the recourse for every goal beyond reach, and the hand's shape.
 */
function planArm(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IArm<string>,
  on: AutoMovieHumanoidBone | undefined,
): IAutoMovieMotionHumanAuthoring.IPart {
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
  const shape: IAutoMovieMotionHumanHand.Shape = props.shape ?? "relaxed";
  const course: ICourse = stages(context, props, props.side, "arm", shape, handAtEntry(context, props.side).position, uses, variations, (goal) =>
    motionHumanReachCourse.arm(context, {
      ...goal,
      ...(props.elbow === undefined ? {} : { bend: props.elbow }),
    }),
  );
  const leans: IAutoMovieMotionHumanAuthoring.ILean[] = recourse(
    context,
    props,
    course,
    uses,
  );
  // The bone the hand's region rides: the other arm's for a dependent arm,
  // else the performer's own segment a goal lays the hand on.
  const rides: AutoMovieHumanoidBone | undefined =
    on ??
    props.stages
      .map((stage: IAutoMovieMotionHumanReach.Stage<string>) =>
        stage.type === "goal"
          ? motionHumanReachCourse.own(context, stage.goal.target)
          : undefined,
      )
      .find((bone: AutoMovieHumanoidBone | undefined) => bone !== undefined);
  const weight: (seconds: number) => number = weighed(course);
  // What the arm keeps clear of, laid on every goal it plans.
  const kept:
    | ((goal: IAutoMovieHumanLimbGoal, seconds: number) => IAutoMovieHumanLimbGoal)
    | undefined =
    props.keep === undefined
      ? undefined
      : motionHumanClearanceSubjects.keeper(context, props.keep);
  const arm: IAutoMovieMotionHumanPrimitive = AutoMovieMotionHumanArm.carried({
    body: context.body,
    side: props.side,
    from: course.start,
    to: course.end ?? props.phases.duration,
    rest: AutoMovieMotionHumanArm.angles(context.entry.pose, props.side),
    goal:
      kept === undefined
        ? (posture: IAutoMovieMotionHumanPosture, seconds: number) =>
            course.read(posture, seconds)
        : (posture: IAutoMovieMotionHumanPosture, seconds: number) =>
            kept(course.read(posture, seconds), seconds),
    weight,
    span: {
      start: course.start,
      ready: course.ready,
      relax: course.relax,
      end: course.end ?? props.phases.duration,
    },
    ...(rides === undefined ? {} : { on: rides }),
  });
  // The reach refusal judged at prepare on the posture beneath each goal
  // stage's arrival (the act's primitives and earlier stages applied), for
  // every goal no lean was offered for; the lean part judges its own.
  const judged: IAutoMovieMotionHumanPrimitive = {
    ...arm,
    prepare: (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
      judge(context, props, leans, before);
      arm.prepare?.(before);
    },
  };
  const primitives: IAutoMovieMotionHumanPrimitive[] = [judged];
  if (props.shape !== undefined) {
    const fingers: ReturnType<typeof AutoMovieMotionHumanHand.prepareFingerWriter> =
      AutoMovieMotionHumanHand.prepareFingerWriter(props.side, props.shape);
    primitives.push({
      channels: [`${props.side}Hand`],
      from: course.start,
      to: course.end ?? props.phases.duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieMotionHumanPosture => {
        const joints: IAutoMovieMotionHumanPosture["joints"] = {
          ...posture.joints,
        };
        // Formed over the reach; a returning arm keeps it to the end.
        fingers(
          joints,
          0,
          seconds >= course.ready ? 1 : weight(seconds),
        );
        return { ...posture, joints };
      },
    });
  }
  return {
    primitives,
    modifiers: [],
    events: shared(course, props.phases.duration),
    claims: [],
    defaults: uses,
    leans,
    attachments: [],
    variations,
  };
}

/*
 * The recourse of every goal stage beyond the arm's reach within its margin at
 * its arrival, climbing the ladder in order: a lean is listed for the act's one
 * trunk solve, from the stage's reach to the upright instant (the arm's return,
 * or the action's end); a rung that cannot close the gap where the target lies
 * (a lowering for a target above the shoulder, a rise for one below it) is
 * passed; a ladder with no rung left refuses the goal.
 */
function recourse(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IArm<string>,
  course: ICourse,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): IAutoMovieMotionHumanAuthoring.ILean[] {
  const leans: IAutoMovieMotionHumanAuthoring.ILean[] = [];
  const limb: IAutoMovieMotionHumanReach.Limb = `${props.side}Arm`;
  const upright: number =
    props.upright === undefined
      ? (course.end ?? props.phases.duration)
      : props.phases.at(props.upright);
  if (props.upright !== undefined && upright < course.relax)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "upright",
      value: props.upright,
      reason: `the body is upright at ${upright} s, before the arm leaves its last goal at ${course.relax} s`,
      fix: "name an upright instant at or after the last stage's leave",
    });
  let ladder: readonly IAutoMovieMotionHumanReach.Recourse[] | undefined =
    props.recourse;
  let opened: number = course.start;
  props.stages.forEach(
    (stage: IAutoMovieMotionHumanReach.Stage<string>, i: number): void => {
      if (stage.type !== "goal") return;
      const at: number = props.phases.at(stage.at);
      const until: number =
        stage.until === undefined ? at : props.phases.at(stage.until);
      // A goal on the performer's own body moves with the posture the act
      // gives it (a palm on a thigh the act's crouch lowers), so the entry
      // posture says nothing of whether it is reached; the arm's planner
      // judges it on the posture beneath it and refuses what it cannot meet.
      if (
        motionHumanReachCourse.live(context, stage.goal.target) &&
        motionHumanReachCourse.partner(context, stage.goal.target) ===
          undefined
      ) {
        opened = until;
        return;
      }
      // A stated ladder climbs nothing when the act is built: its lean rung
      // offers the goal to the act's one lean, which solves to the least lean
      // on the posture beneath (none when none is needed), and every other
      // goal is judged at prepare on that posture.
      if (props.recourse !== undefined) {
        if (props.recourse.includes("lean"))
          leans.push({
            goal: stage.goal,
            from: opened,
            at,
            until: Math.max(at, until),
            to: Math.max(upright, until),
          });
        opened = until;
        return;
      }
      const reach: IAutoMovieMotionHumanReach.IMeasured = measured(
        context,
        {
          limb,
          side: props.side,
          target: stage.goal.target,
          seconds: at,
          effector: stage.goal.effector,
          ...(stage.goal.margin === undefined
            ? {}
            : { margin: stage.goal.margin }),
        },
        uses,
      );
      const reached: number = opened;
      opened = until;
      if (reach.slack >= 0) return;
      if (ladder === undefined) {
        const valued: IAutoMovieMotionHumanDefault.IValued =
          AutoMovieMotionHumanDefaults.value(context, { key: "reach.recourse" });
        uses.push(valued.use);
        ladder = Array.isArray(valued.value)
          ? (valued.value as readonly IAutoMovieMotionHumanReach.Recourse[])
          : [];
      }
      const above: boolean = targetAboveShoulder(context, props.side, stage.goal, at);
      for (const rung of ladder) {
        if (rung === "lean") {
          leans.push({
            goal: stage.goal,
            from: reached,
            at,
            until: Math.max(at, until),
            to: Math.max(upright, until),
          });
          return;
        }
        if (rung === "lower") {
          if (above) continue;
          pendingAuthoringMember(
            "AutoMovieMotionHumanReach recourse lower (the bend law's stoop or squat)",
            "L39",
            [context, stage],
          );
        }
        if (rung === "turn")
          pendingAuthoringMember(
            "AutoMovieMotionHumanReach recourse turn",
            "L39",
            [context, stage],
          );
        if (rung === "step")
          pendingAuthoringMember(
            "AutoMovieMotionHumanReach recourse step (AutoMovieMotionHumanStep.stance)",
            "M2",
            [context, stage],
          );
        // A rise onto the toes only lifts the shoulder.
        if ((rung as string) === "rise" && above)
          pendingAuthoringMember(
            "AutoMovieMotionHumanReach recourse rise (AutoMovieMotionHumanFoot's heel lift)",
            "M2",
            [context, stage],
          );
      }
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: `stages[${i}].goal.target`,
        value: reach.distance,
        feasible: { kind: "range", minimum: 0, maximum: reach.reach, unit: "m" },
        reason: `the ${props.side} arm reaches ${mm(reach.reach)} mm from the shoulder within its margin, and the target lies ${mm(reach.distance)} mm away with no recourse left to close the gap`,
        fix: "bring the target nearer, widen the margin, or add a rung such as lean to the recourse",
      });
    },
  );
  return leans;
}

/*
 * Millimetres to the unit, for a refusal's reason.
 */
function mm(metres: number): string {
  return (1000 * metres).toFixed(0);
}

/*
 * Whether a goal's target lies above the arm's shoulder on the entry posture.
 */
function targetAboveShoulder(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  goal: IAutoMovieMotionHumanEffectorGoal,
  seconds: number,
): boolean {
  const target: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: goal.target,
    seconds,
  }).position;
  return (
    target.y >
    HumanReachCheck.check(
      context.body,
      context.entry.posture,
      `${side}Arm`,
      target,
    ).root.y
  );
}

/*
 * A course's weight: 0 before it starts, minimum-jerk up to 1 at `ready`, 1
 * on the course, minimum-jerk back to 0 at `end`, or 1 to the end for a limb
 * that stays.
 */
function weighed(course: ICourse): (seconds: number) => number {
  return (seconds: number): number => {
    if (seconds <= course.start) return 0;
    if (seconds < course.ready)
      return (course.rise ?? AutoMovieEngineMotionSampling.minimumJerkShare)(
        (seconds - course.start) / (course.ready - course.start),
      );
    if (seconds <= course.relax || course.end === undefined) return 1;
    if (seconds >= course.end) return 0;
    return (
      1 -
      AutoMovieEngineMotionSampling.minimumJerkShare(
        (seconds - course.relax) / (course.end - course.relax),
      )
    );
  };
}

/*
 * A limb's placement at the entry in the performer's floor frame: the end
 * joint and its turn, carried with the body as it moves.
 */
interface IOrigin {
  point: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}

function origin(
  context: IAutoMovieMotionHumanActionContext,
  limb: "arm" | "leg",
  side: AutoMovieHumanSide,
): IOrigin {
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const frame: { origin: IAutoMovieVector3; yaw: number } = {
    origin: posture.root,
    yaw: posture.yaw,
  };
  const world: IAutoMovieRigidTransform =
    limb === "leg"
      ? {
          position: context.entry.feet[side].ankle,
          rotation: context.entry.feet[side].rotation,
        }
      : ((): IAutoMovieRigidTransform => {
          const hand: AutoMovieHumanoidBone = `${side}Hand`;
          const bone: IAutoMovieResolvedBone = poseBones(
            context.body,
            context.entry.pose,
            undefined,
            new Set([hand]),
          ).get(hand)!;
          return { position: bone.worldPosition, rotation: bone.worldRotation };
        })();
  return {
    point: HumanFrame.local(frame, world.position),
    rotation: AutoMovieEngineQuaternion.multiply(
      HumanFrame.turn(-posture.yaw),
      world.rotation,
    ),
  };
}

/*
 * A limb written straight from its goal course by inverse kinematics: its
 * entry placement, carried by the body, blended toward the course by the
 * course's weight.
 */
function direct(
  context: IAutoMovieMotionHumanActionContext,
  limb: IAutoMovieMotionHumanReach.Limb,
  from: IOrigin,
  course: ICourse,
  duration: number,
): IAutoMovieMotionHumanPrimitive {
  const weight: (seconds: number) => number = weighed(course);
  const side: AutoMovieHumanSide = limb.startsWith("left") ? "left" : "right";
  return {
    channels: [limb],
    from: course.start,
    to: course.end ?? duration,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieMotionHumanPosture => {
      const goal: IAutoMovieHumanLimbGoal = course.read(posture, seconds);
      const rest: IAutoMovieHumanLimbGoal = {
        point: HumanFrame.point(
          { origin: posture.root, yaw: posture.yaw },
          from.point,
        ),
        rotation: AutoMovieEngineQuaternion.multiply(
          HumanFrame.turn(posture.yaw),
          from.rotation,
        ),
        bend: limb.endsWith("Leg")
          ? AutoMovieMotionHumanBend.knee(context.body, posture, side)
          : AutoMovieMotionHumanBend.hang(context.body, posture, side),
        ...(goal.contact === undefined ? {} : { contact: goal.contact }),
      };
      return {
        ...posture,
        limbs: {
          ...posture.limbs,
          [limb]: motionHumanReachCourse.blend(rest, goal, weight(seconds)),
        },
      };
    },
  };
}

/*
 * A strike's contact speed: the stated speed, or the released prop's launch
 * speed at the contact.
 */
function strikeSpeed(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IStrike<string>,
  at: number,
): number {
  const drive: IAutoMovieMotionHumanReach.Drive = props.drive;
  if (drive.type === "release") {
    const launch: IAutoMovieMotionPropLaunch | undefined = context
      .prop(drive.prop)
      .launchAt?.(at);
    if (launch === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "drive",
        value: drive.prop,
        reason: `${drive.prop} is not launched at the contact (${at} s), so it gives no speed`,
        fix: "launch the prop at the strike's contact instant, or state the speed",
      });
    return AutoMovieEngineVector3.length(launch.velocity);
  }
  if (!(drive.speed > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "drive.speed",
      value: drive.speed,
      feasible: { kind: "range", minimum: 0, maximum: Infinity, unit: "m/s" },
      reason: "a strike meets its goal at a positive speed",
      fix: "state the contact speed in metres per second, above 0",
    });
  return drive.speed;
}

/*
 * The share of a minimum-jerk speed rise's distance covered by a share of its
 * time: the integral of `10 u^3 - 15 u^4 + 6 u^5`, which is 1/2 at the end.
 */
function risen(u: number): number {
  const v: number = Math.max(0, Math.min(1, u));
  return v ** 4 * (2.5 - 3 * v + v * v);
}

/*
 * A strike's run along its line, about the contact: how long before the
 * contact it leaves the wind-up, how long after it stops, and where it is at
 * a time from the contact, metres along the line from the contact point.
 */
interface IStrikeProfile {
  before: number;
  after: number;
  along(fromContact: number): number;
}

/*
 * A strike whose speed peaks at the contact: a minimum-jerk speed rise from
 * rest over `rise` seconds, which covers half the speed times the rise, and the
 * same fall to rest over the follow-through.
 */
function peaked(speed: number, rise: number, follow: number): IStrikeProfile {
  const fall: number = (2 * follow) / speed;
  return {
    before: rise,
    after: fall,
    along: (t: number): number => {
      if (t <= -rise) return (-speed * rise) / 2;
      if (t <= 0)
        return -(speed * rise) / 2 + speed * rise * risen((t + rise) / rise);
      if (t <= fall) return speed * fall * (t / fall - risen(t / fall));
      return follow;
    },
  };
}

/*
 * A strike that lands past its peak: one minimum-jerk unit of length `D` over
 * `T` seconds, whose speed `30 u^2 (1 - u)^2 D / T` peaks at `1.875 D / T`, the
 * contact speed over the impact share, and falls to the impact share of it at
 * `u_c = (1 + sqrt(1 - sqrt(impact))) / 2`, where `16 u^2 (1 - u)^2` is the
 * share. The unit's rest of the way past the contact is the follow-through, so
 * `D = follow / (1 - s(u_c))` and `T = 1.875 D impact / speed`.
 */
function landed(
  speed: number,
  impact: number,
  follow: number,
): IStrikeProfile {
  if (!(impact > 0 && impact <= 1))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "impact",
      value: impact,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason: "the contact speed is a share of the peak above 0 and at most 1",
      fix: "state the share of the peak speed the strike lands at, such as 0.78 for a punch",
    });
  if (!(follow > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "follow",
      value: follow,
      feasible: { kind: "range", minimum: 0, maximum: Infinity, unit: "m" },
      reason: "a strike landing past its peak still moves at the contact, so it travels on past it",
      fix: "state a positive follow-through",
    });
  const contact: number = (1 + Math.sqrt(1 - Math.sqrt(impact))) / 2;
  const covered: number =
    AutoMovieEngineMotionSampling.minimumJerkShare(contact);
  const length: number = follow / (1 - covered);
  const duration: number = (1.875 * length * impact) / speed;
  return {
    before: contact * duration,
    after: (1 - contact) * duration,
    along: (t: number): number =>
      length *
      (AutoMovieEngineMotionSampling.minimumJerkShare(
        contact + t / duration,
      ) -
        covered),
  };
}

/*
 * The reach refusal at prepare: every goal stage no lean was offered for,
 * measured at its arrival on the posture beneath it (the stack's posture so
 * far, the target read live on it), refused when it lies beyond the arm's
 * reach within its margin there. It reads nominal goals, so no refusal
 * depends on the seed.
 */
function judge(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IArm<string>,
  leans: readonly IAutoMovieMotionHumanAuthoring.ILean[],
  before: IAutoMovieMotionHumanPrimitive.Reader,
): void {
  const leaned: ReadonlySet<IAutoMovieMotionHumanEffectorGoal> = new Set(
    leans.map((lean: IAutoMovieMotionHumanAuthoring.ILean) => lean.goal),
  );
  props.stages.forEach(
    (stage: IAutoMovieMotionHumanReach.Stage<string>, i: number): void => {
      if (stage.type !== "goal" || leaned.has(stage.goal)) return;
      const at: number = props.phases.at(stage.at);
      const reach: IAutoMovieMotionHumanReach.IMeasured = measured(
        context,
        {
          limb: `${props.side}Arm`,
          side: props.side,
          target: stage.goal.target,
          seconds: at,
          effector: stage.goal.effector,
          ...(stage.goal.margin === undefined
            ? {}
            : { margin: stage.goal.margin }),
        },
        [],
        before,
      );
      if (reach.slack < 0)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: `stages[${i}].goal.target`,
          value: reach.distance,
          feasible: { kind: "range", minimum: 0, maximum: reach.reach, unit: "m" },
          reason: `on the posture beneath it at ${at} s, the ${props.side} arm reaches ${mm(reach.reach)} mm from the shoulder within its margin and the target lies ${mm(reach.distance)} mm away`,
          fix: "bring the target nearer, move the body nearer in the act, or offer the goal to a lean",
        });
    },
  );
}

/*
 * `measure` with its defaults' uses recorded, on the entry posture, or on the
 * posture beneath at the second when the stack's posture so far is given.
 */
function measured(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IMeasure,
  uses: IAutoMovieMotionHumanDefault.IUse[],
  before?: IAutoMovieMotionHumanPrimitive.Reader,
): IAutoMovieMotionHumanReach.IMeasured {
  const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
  const posture: IAutoMovieMotionHumanPosture =
    before === undefined ? context.entry.posture : before(props.seconds);
  const target: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: props.target,
    seconds: props.seconds,
    ...(before === undefined
      ? {}
      : { before: (seconds: number) => before(seconds) }),
  }).position;
  const margin: IAutoMovieMotionGoal.Margin =
    props.margin ?? {
      type: "bend",
      least: defaulted(context, "reach.margin", uses),
    };
  const upper: number = arm
    ? context.body.measure.upperArm
    : context.body.measure.thigh;
  const lower: number = arm
    ? context.body.measure.forearm
    : context.body.measure.shank;
  const extent: number = effectorExtent(context, props);
  const reach: number = marginReach(margin, upper, lower) + extent;
  const check: IAutoMovieMotionHumanReach.ICheck = HumanReachCheck.check(
    context.body,
    posture,
    props.limb,
    target,
  );
  const slack: number = reach - check.distance;
  const travel: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(target, effectorAtEntry(context, props)),
  );
  if (slack >= 0 || !arm)
    return {
      distance: check.distance,
      reach,
      slack,
      lean: 0,
      step: slack >= 0 ? 0 : -slack,
      travel,
    };
  const limit: number = defaulted(context, "reach.lean", uses);
  function short(pitch: number): number {
    return (
      HumanReachCheck.check(
        context.body,
        HumanTrunkPose.tip(context.body, posture, pitch, 0),
        props.limb,
        target,
      ).distance - reach
    );
  }
  const left: number = short(limit);
  if (left > 0)
    return { distance: check.distance, reach, slack, lean: limit, step: left, travel };
  let low: number = 0;
  let high: number = limit;
  while (high - low > 0.01) {
    const middle: number = (low + high) / 2;
    if (short(middle) <= 0) high = middle;
    else low = middle;
  }
  return { distance: check.distance, reach, slack, lean: high, step: 0, travel };
}

/*
 * The distance a margin lets a two-segment limb's root and end joint lie
 * apart: a share of the segments' length, or the middle joint flexed at least
 * the least, by the law of cosines.
 */
function marginReach(
  margin: IAutoMovieMotionGoal.Margin,
  upper: number,
  lower: number,
): number {
  if (margin.type === "share") return margin.share * (upper + lower);
  const flexion: number = (margin.least * Math.PI) / 180;
  return Math.sqrt(
    upper * upper + lower * lower + 2 * upper * lower * Math.cos(flexion),
  );
}

/*
 * Run a planning step with its refusals' axes prefixed by an arm's key.
 */
function prefixed<T>(prefix: string, run: () => T): T {
  try {
    return run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal)
      throw new AutoMovieMotionHumanRefusal({
        kind: error.kind,
        axis: `${prefix}${error.axis}`,
        value: error.value,
        feasible: error.feasible,
        reason: error.reason,
        fix: error.fix,
      });
    throw error;
  }
}

/*
 * The effector's distance from the limb's end joint: a hand surface's from
 * the wrist (the palm when unnamed), a held or worn point's from the arm's
 * wrist at the entry, a sole point's from the ankle.
 */
function effectorExtent(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IMeasure,
): number {
  const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
  const effector: IAutoMovieMotionHumanEffector | undefined = props.effector;
  if (arm && (effector?.type === "held" || effector?.type === "worn"))
    return AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        effectorAtEntry(context, props),
        handAtEntry(context, props.side).position,
      ),
    );
  if (arm)
    return AutoMovieEngineVector3.length(
      HumanHand.offset(
        context.body,
        props.side,
        effector?.type === "hand" ? (effector.surface ?? "palm") : "palm",
        "relaxed",
      ).point,
    );
  const point: NonNullable<IAutoMovieMotionHumanEffector.IFoot["point"]> =
    effector?.type === "foot" ? (effector.point ?? "sole") : "sole";
  return AutoMovieEngineVector3.length(
    context.body.surfaces.sockets[socketName(point, props.side)].point,
  );
}

/*
 * Where the effector stands on the entry posture, world metres.
 */
function effectorAtEntry(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IMeasure,
): IAutoMovieVector3 {
  const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
  const effector: IAutoMovieMotionHumanEffector | undefined = props.effector;
  if (arm && (effector?.type === "held" || effector?.type === "worn"))
    return AutoMovieMotionHumanFrame.at(context, {
      target:
        effector.site === undefined
          ? { type: "root", entity: effector.prop }
          : { type: "site", entity: effector.prop, site: effector.site },
      seconds: 0,
    }).position;
  if (arm) {
    const surface: IAutoMovieMotionHumanHand.Surface =
      effector?.type === "hand" ? (effector.surface ?? "palm") : "palm";
    const hand: IAutoMovieRigidTransform = handAtEntry(context, props.side);
    return AutoMovieEngineVector3.add(
      hand.position,
      AutoMovieEngineQuaternion.rotateVector(
        hand.rotation,
        HumanHand.offset(context.body, props.side, surface, "relaxed").point,
      ),
    );
  }
  const point: NonNullable<IAutoMovieMotionHumanEffector.IFoot["point"]> =
    effector?.type === "foot" ? (effector.point ?? "sole") : "sole";
  const foot: IAutoMovieRigidTransform = {
    position: context.entry.feet[props.side].ankle,
    rotation: context.entry.feet[props.side].rotation,
  };
  return AutoMovieEngineVector3.add(
    foot.position,
    AutoMovieEngineQuaternion.rotateVector(
      foot.rotation,
      context.body.surfaces.sockets[socketName(point, props.side)].point,
    ),
  );
}

/*
 * A foot point's sole socket name on a side.
 */
function socketName(
  point: NonNullable<IAutoMovieMotionHumanEffector.IFoot["point"]>,
  side: AutoMovieHumanSide,
): AutoMovieHumanoidSocket {
  return side === "left" ? `${point}Left` : `${point}Right`;
}

/*
 * The hand bone's world frame on the entry pose.
 */
function handAtEntry(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): IAutoMovieRigidTransform {
  const name: AutoMovieHumanoidBone = `${side}Hand`;
  const bone: IAutoMovieResolvedBone = poseBones(
    context.body,
    context.entry.pose,
    undefined,
    new Set([name]),
  ).get(name)!;
  return { position: bone.worldPosition, rotation: bone.worldRotation };
}

/*
 * A limb's goal on a posture: the goal the posture carries for it, else the
 * end joint, its turn and its middle joint where the posture places them.
 */
function limbGoal(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
  limb: IAutoMovieMotionHumanReach.Limb,
  side: AutoMovieHumanSide,
): IAutoMovieHumanLimbGoal {
  const carried: IAutoMovieHumanLimbGoal | undefined = posture.limbs?.[limb];
  if (carried !== undefined) return carried;
  const arm: boolean = limb.endsWith("Arm");
  const end: AutoMovieHumanoidBone = arm ? `${side}Hand` : `${side}Foot`;
  const middle: AutoMovieHumanoidBone = arm
    ? `${side}LowerArm`
    : `${side}LowerLeg`;
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    context.body,
    resolveHumanPosture(context.body, posture),
    undefined,
    new Set([end, middle]),
  );
  return {
    point: bones.get(end)!.worldPosition,
    rotation: bones.get(end)!.worldRotation,
    bend: bones.get(middle)!.worldPosition,
  };
}

/*
 * The limb's effector point on a posture: its goal's contact point, or its end
 * joint.
 */
function effectorPoint(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
  limb: IAutoMovieMotionHumanReach.Limb,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  const goal: IAutoMovieHumanLimbGoal = limbGoal(context, posture, limb, side);
  return goal.contact === undefined || goal.rotation === undefined
    ? goal.point
    : AutoMovieEngineVector3.add(
        goal.point,
        AutoMovieEngineQuaternion.rotateVector(goal.rotation, goal.contact),
      );
}

/*
 * A hand goal moved to the other hand: its surface kept, its side replaced.
 */
function sided(
  goal: IAutoMovieMotionHumanEffectorGoal,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanEffectorGoal {
  return goal.effector.type === "hand"
    ? { ...goal, effector: { ...goal.effector, side } }
    : goal;
}

/*
 * The bone of the other arm an arm's goal stages ride, or none: a site or a
 * link of the performer's own other arm.
 */
function ridden(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IArm<string>,
  other: AutoMovieHumanSide,
): AutoMovieHumanoidBone | undefined {
  const bones: readonly AutoMovieHumanoidBone[] = [
    `${other}Shoulder`,
    `${other}UpperArm`,
    `${other}LowerArm`,
    `${other}Hand`,
  ];
  for (const stage of props.stages) {
    if (stage.type !== "goal") continue;
    const bone: AutoMovieHumanoidBone | undefined = motionHumanReachCourse.own(
      context,
      stage.goal.target,
    );
    if (bone !== undefined && bones.includes(bone)) return bone;
  }
  return undefined;
}


/*
 * Parts merged into one: every list concatenated in order.
 */
function merge(
  parts: readonly IAutoMovieMotionHumanAuthoring.IPart[],
): IAutoMovieMotionHumanAuthoring.IPart {
  return {
    primitives: parts.flatMap((p) => p.primitives),
    modifiers: parts.flatMap((p) => p.modifiers),
    events: parts.flatMap((p) => p.events),
    claims: parts.flatMap((p) => p.claims),
    defaults: parts.flatMap((p) => p.defaults),
    leans: parts.flatMap((p) => p.leans),
    attachments: parts.flatMap((p) => p.attachments),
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
