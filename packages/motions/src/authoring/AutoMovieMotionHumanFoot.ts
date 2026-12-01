import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionInfluence,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanLeg } from "../compose/internal/AutoMovieMotionHumanLeg";
import { prepareHumanLimbTrack } from "../compose/prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanFoot } from "../posture/internal/HumanFoot";
import { poseBones } from "../posture/internal/poseBones";
import { resolveHumanPosture } from "../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLimits } from "./AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";
import { humanFootOffset } from "../posture/internal/humanFootOffset";
import { HumanFootRotation } from "../posture/internal/HumanFootRotation";
import { prepareHumanFootPoint } from "../posture/internal/prepareHumanFootPoint";

/**
 * Places a foot: planted on a surface bearing on a point, rocked about its
 * ball or heel (the forefoot and heel rockers, Perry and Burnfield), or turned
 * about the vertical through its ball or heel. Each is a leg track whose foot
 * the leg closes on after the trunk's tracks, so a lean, a look or a balance
 * shift never drags it.
 *
 * Use Foot for a foot that holds or turns in place while the rest of the body
 * acts. To move the feet somewhere, use `AutoMovieMotionHumanStep` or
 * `AutoMovieMotionHumanBase.travel`, which plant their own feet.
 */
export namespace AutoMovieMotionHumanFoot {
  /**
   * Read where a point of a foot's sole lies on the foot: its offset from the
   * ankle joint in the foot's rest frame.
   *
   * Use it where a law derives a goal from the foot's own geometry: an ankle
   * placed so the ball lands on a rung, a heel's reach behind the ankle. For a
   * foot planted on a surface, compose `plant`, which places the bearing point
   * itself. Inputs: the body; `side`, the foot; `point`, the sole point; `toes`,
   * the toes' flexion, degrees, positive lifting them, 0 when absent, which
   * moves only a point the toes carry. Result: metres from the ankle joint, in the
   * foot's rest frame, the frame a foot placement's rotation turns. No
   * refusal; skill and seed change nothing here.
   *
   * Modeled on Unity `Animator.GetBoneTransform` read in the foot's rest frame.
   *
   * @param body The body.
   * @param side The foot.
   * @param point The sole point.
   * @param toes The toes' flexion, degrees; 0 when absent.
   * @returns The offset, metres.
   */
  export function offset(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    point: IAutoMovieMotionHumanFoot.Point,
    toes: number = 0,
  ): IAutoMovieVector3 {
    return humanFootOffset(body, side, point, toes);
  }

  /**
   * Bounce a seated foot's heel at a rate, its ball kept planted on its
   * support.
   *
   * The heel rises by `lift` metres and falls back each cycle, the foot
   * rocking about its ball (the forefoot rocker, Perry and Burnfield).
   * Result: a part on the leg; the ball's plant kept.
   *
   * Modeled on Final IK `GrounderIK`'s heel lift about the ball.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, window, foot, rate and lift.
   * @returns The part.
   * @todo Not implemented: the call throws until its body lands.
   * @throws {AutoMovieMotionHumanRefusal} `base` (axis `base`) when not seated:
   *   sit first; `parameter` (axis `rate`) for a rate that is not positive;
   *   `reach` (axis `lift`) for a lift the ankle cannot take, with the
   *   feasible range: lift less.
   */
  export function bounce<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IBounce<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanFoot.bounce",
      [context, props],
    );
  }

  /**
   * Press a pedal with one foot and let it up, once or many times: a piano's
   * pedal, a car's, a bass drum's or a sewing machine's.
   *
   * Use it for a foot whose heel stays down. Use
   * `AutoMovieMotionHumanReach.leg` to bring the foot there, and `rock` for a
   * foot rolling on the floor.
   *
   * The ball of the foot rides the pedal's face while the foot turns about its
   * pivot. Presses follow one curve, at rest at each `at` and `until`.
   *
   * Result: the leg and foot over the presses, a contact window on the pedal,
   * its drive, and the events `down<n>` and `up<n>` from 1. Skill and seed change
   * nothing.
   *
   * Modeled on Godot `TwoBoneIK3D` (`scene/3d/two_bone_ik_3d.h` at
   * 7c97c297793ce4711679491d34693a5719a79ebe).
   *
   * @param context The occurrence's context.
   * @param props The foot, the pedal, its articulation and the presses.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `articulation`) for
   *   one the pedal's entity lacks: name one it has. `parameter` (axis
   *   `presses[i]`) for presses that overlap or leave the act: space them.
   *   `reach` (axis `target`) for a pedal the ball cannot reach from the pivot:
   *   set the heel nearer.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function pedal<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IPedal<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanFoot.pedal",
      [context, props],
    );
  }

  /**
   * Slide a loaded foot along its support: its contact part stays on the
   * surface, travels by `along` on a minimum-jerk trajectory, and stops at `to`, as
   * a bowler's slide step does.
   *
   * The contact window declares its tangential motion, so the motion audit
   * reads a slide, not slip. Result: a part on the leg; a planted support with
   * declared tangential motion over the window.
   *
   * Modeled on Unity `Animator.MatchTarget` with the contact kept on its surface.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, foot, window, travel and contact part.
   * @returns The part.
   * @todo Not implemented: the call throws until its body lands.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `to`) for a window
   *   that does not run forward: end it after `from`; `reach` (axis `along`)
   *   when the slide leaves the leg's reach from the hip: slide less.
   */
  export function slide<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.ISlide<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanFoot.slide",
      [context, props],
    );
  }

  /**
   * How high above a foot's lowest sole point a part of its sole still counts
   * as on the floor, metres: 6 mm, under half the 12.9 mm mean minimum toe
   * clearance of a swinging foot in normal walking (Winter 1992, "Foot
   * trajectory in human gait", Physical Therapy 72(1):45-53), so a foot at the
   * lowest point of a normal swing does not read as bearing.
   *
   * Use it where a law tells a bearing sole from a lifted one, such as which
   * sockets of a foot stand on a platform.
   */
  export const BEARING: number = HumanFoot.BEARING;

  /**
   * Read where a foot's three sole sockets are on a posture: the heel, the
   * ball and the toe, heel first, each on the bone it rides, so the toe socket
   * of jointed toes moves with the toes.
   *
   * Use it to test where a foot stands, such as whether its sole lies on a
   * platform or how high its lowest point is. For a point on a foot placed by
   * a law's own geometry, read `point`. Inputs: `side`, the foot; `posture`,
   * the posture to read, the action's entry pose when absent. Result: world
   * metres. No refusal; skill and seed change nothing here.
   *
   * Modeled on Unity `Animator.GetBoneTransform` for the foot's sole sockets.
   *
   * @param context The action's context.
   * @param props The foot and the posture.
   * @returns The heel, ball and toe sockets, world metres.
   */
  export function sockets(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.ISocketsProps,
  ): IAutoMovieMotionHumanFoot.ISocket[] {
    const pose: IAutoMoviePose =
      props.posture === undefined
        ? context.entry.pose
        : resolveHumanPosture(context.body, props.posture);
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      poseBones(context.body, pose);
    return HumanFoot.sockets(context.body, bones, props.side);
  }

  /**
   * Read where a point of a foot's sole lies in the world for a foot placed by
   * its ankle and rotation.
   *
   * Use it where a law derives geometry from a foot it places itself, such as
   * where the ball of a foot planted on a rung lands. Inputs: `side`, the
   * foot; `point`, the sole point; `foot`, the ankle joint, world metres, and
   * the foot's world rotation from rest; `toes`, the toes' flexion, degrees,
   * positive lifting them, 0 when absent. Result: world metres. No refusal;
   * skill and seed change nothing here.
   *
   * Modeled on Drake `RigidTransform` applied to the sole point.
   *
   * @param body The body.
   * @param props The foot, the point, the placement and the toes' flexion.
   * @returns The point, world metres.
   */
  export function point(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanFoot.IPointProps,
  ): IAutoMovieVector3 {
    return prepareHumanFootPoint(body, props.side, props.point, props.toes ?? 0)(props.foot);
  }

  /**
   * Place a foot by keeping one of its sole points on a given world point:
   * the foot turned to a heading, a pitch and a roll, and its ankle put where
   * that point lands where asked.
   *
   * Use it to derive a foot's goal from where it bears, such as a ball on a
   * rung or a heel on a step's edge; pass the result as a leg goal or a
   * `plant`'s placement. Inputs: `side`, the foot; `pivot`, the sole point
   * kept on `at`, or an ankle-local offset; `at`, world metres; `heading`,
   * degrees about +Y; `pitch`, degrees, positive toes up; `toes`, the toes'
   * flexion, degrees, 0 when absent; `roll`, degrees about the foot's forward
   * axis, positive lifting its outer border, 0 when absent. Result: the
   * ankle, world metres, and the foot's world rotation from rest. No refusal;
   * skill and seed change nothing here.
   *
   * Modeled on Final IK `GrounderIK`'s foot pivot, the ankle placed so the pivot lands on its point.
   *
   * @param body The body.
   * @param props The foot, its pivot, where it bears and its attitude.
   * @returns The foot's placement.
   */
  export function placement(
    body: IAutoMovieMotionHumanBody,
    props: IAutoMovieMotionHumanFoot.IPlacementProps,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    return HumanFoot.pivot(
      body,
      props.side,
      props.pivot,
      props.at,
      props.heading,
      props.pitch,
      props.toes ?? 0,
      props.roll ?? 0,
    );
  }

  /**
   * A foot's world rotation from rest for a heading, a pitch and a roll, the
   * rotation a foot placement carries.
   *
   * Use it to orient a foot a law places itself; read a placed foot's angles
   * back with `attitude`. No refusal; skill and seed change nothing here.
   *
   * Modeled on Unity `Quaternion.Euler` with the foot's heading, pitch and roll.
   *
   * @param heading Degrees about +Y; 0 faces world +Z.
   * @param pitch Degrees, positive toes up.
   * @param roll Degrees about the foot's forward axis, positive lifting its
   *   outer border; 0 when absent.
   * @returns The rotation.
   */
  export function rotation(
    heading: number,
    pitch: number,
    roll: number = 0,
  ): IAutoMovieQuaternion {
    return HumanFootRotation(heading, pitch, roll);
  }

  /**
   * A foot rotation's heading, pitch and roll, as `rotation` takes them.
   *
   * The heading is read off the foot's lateral axis, which a pitch leaves
   * level, so it holds when the foot points past vertical; the pitch then
   * runs past ±90°. Use it to keep a placed foot's heading while changing its
   * pitch, or to compare two feet's pitches. No refusal; skill and seed change
   * nothing here.
   *
   * Modeled on Unity `Quaternion.eulerAngles`, read off the foot's lateral axis.
   *
   * @param rotation The foot's world rotation from rest.
   * @returns Its heading, pitch and roll, degrees.
   */
  export function attitude(rotation: IAutoMovieQuaternion): IAutoMovieMotionHumanFoot.IAttitude {
    const angles: { heading: number; pitch: number } =
      HumanFoot.headingPitch(rotation);
    return {
      heading: angles.heading,
      pitch: angles.pitch,
      roll: HumanFoot.roll(rotation),
    };
  }

  /**
   * Puts a foot down on a surface and keeps it there over a window: bearing on
   * the ball, the heel, the toe or the whole sole, the sole laid along the
   * surface.
   *
   * Use it for a foot that holds a place while the body acts: a foot on a
   * ladder rung, a braced back foot, a foot on a kerb or a held pedal. To walk
   * somewhere, use `AutoMovieMotionHumanBase.travel` or
   * `AutoMovieMotionHumanStep.toward`; to raise the heel or toes of a planted
   * foot add `rock`; to turn it on the spot, `pivot`.
   *
   * The target's origin is where the bearing point lies and its +Y the
   * surface's outward normal; its heading (+Z) turns the foot. `point` is the
   * bearing socket, the middle of heel and ball (`sole`) when absent. A
   * `frozen` plant (the default) reads the target once at `from` and holds the
   * foot there in the world; a `live` plant holds it in the target's frame,
   * read at every second, for a moving deck, a pedal or a partner's thigh.
   * The leg is keyed at `from` and `to`, blends onto the site over the
   * phases' default opening ramp, holds fully between, and blends off by
   * `to`. The motion's contacts gain a `plant` of the foot over the window,
   * on the prop the target names or on the ground. `freedom` is carried by
   * the contact reader of the target's prop; the foot itself holds the whole
   * frame.
   *
   * Result: a leg track keyed at `from` and `to`, a live input for a `live`
   * plant, and the contact; no event and no default. Skill and seed change
   * nothing here: where a foot goes is the law's choice.
   *
   * Source: foot placement as a two-link leg solved to a surface point with
   * the sole aligned to the surface (Perry and Burnfield, Gait Analysis, 2nd
   * ed., the foot's rockers).
   *
   * @param context The occurrence's context.
   * @param props The phases, the foot, the surface, the bearing point and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `target` when the hip at
   *   the act's entry lies farther from the planted ankle than the straight
   *   leg, with the leg's length feasible (fix: bring the target nearer or
   *   move the base first); `parameter` on `to` when the window does not run
   *   forward (fix: end it after `from`).
   */
  export function plant<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IPlant<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    forward(props.to, from, to);
    const offset: IAutoMovieVector3 = humanFootOffset(
      context.body,
      props.side,
      props.point ?? "sole",
    );
    const opening: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      { target: props.target, seconds: from },
    );
    const placed: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: AutoMovieEngineVector3.subtract(
        opening.position,
        AutoMovieEngineQuaternion.rotateVector(opening.rotation, offset),
      ),
      rotation: opening.rotation,
    };
    reachable(context, props.side, placed.ankle);
    const goal: IAutoMovieHumanLimbGoal = AutoMovieMotionHumanLeg.goal(
      context.body,
      context.entry.posture,
      props.side,
      placed,
      true,
    );
    const live: boolean = props.track === "live";
    const input: string = `foot.plant ${props.side} ${props.from}-${props.to}`;
    // A live goal is the same goal read in the target's frame at `from`: the
    // ankle at minus the bearing offset, the foot turned as the frame.
    const held: prepareHumanLimbTrack.IKey["goal"] = live
      ? {
          ...goal,
          point: AutoMovieEngineRigidTransform.localPoint(opening, goal.point),
          bend: AutoMovieEngineRigidTransform.localPoint(opening, goal.bend),
          rotation: AutoMovieEngineQuaternion.identity(),
        }
      : { ...goal, rotation: placed.rotation };
    return prepareHumanPart({
      tracks: [
        prepareHumanLimbTrack({
          body: context.body,
          limb: `${props.side}Leg`,
          from,
          to,
          ...(live ? { input } : {}),
          ...ramp(props.phases.influence({ from: props.from, to: props.to })),
          command: "AutoMovieMotionHumanFoot.plant",
          ...(context.work === undefined ? {} : { work: context.work }),
          keys: [from, to].map(
            (seconds: number): prepareHumanLimbTrack.IKey => ({
              type: "stop",
              time: seconds,
              goal: held,
              pose: context.entry.pose,
              ...(live
                ? {
                    frame: AutoMovieMotionHumanFrame.at(context, {
                      target: props.target,
                      seconds,
                    }),
                  }
                : {}),
            }),
          ),
        }),
      ],
      inputs: live ? [{ name: input, target: props.target }] : [],
      contacts: [
        {
          part: `${props.side}Foot`,
          kind: "plant",
          support: support(context, props.target),
          from: from / props.phases.duration,
          to: to / props.phases.duration,
        },
      ],
    });
  }

  /**
   * Keeps a foot's existing floor plant until a named release.
   *
   * Use this when an action starts from its predecessor's displayed foot
   * pose, such as before take-off. The ankle and rotation stay fixed in world
   * space from `start` to `to`. The part reuses the entry's ground contact
   * and is empty when the foot enters unplanted or on a prop. Use `plant` to
   * establish a new contact or to follow a moving support.
   *
   * Result: a leg track keyed at `start` and `to`, on which the leg closes as
   * the body moves, and the entry's ground contact over the window; no event
   * and no default. Skill and seed leave the foot's placement fixed. The leg
   * is a two-link fit as in {@link plant}.
   *
   * @param context The occurrence's context.
   * @param props The phases, the foot and its release instant.
   * @returns The part and its inherited ground contact.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `to` if it does not
   *   follow `start`; choose a later release instant.
   */
  export function keep<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IKeep<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const from: number = props.phases.at("start");
    const to: number = props.phases.at(props.to);
    forward(props.to, from, to);
    const foot: IAutoMovieMotionHumanEntryState.IFoot =
      context.entry.feet[props.side];
    const support: IAutoMovieMotionHumanEntryState.ISupport | undefined =
      context.entry.supports.find(
        (entry: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          entry.part === `${props.side}Foot` &&
          entry.kind === "plant" &&
          entry.support.kind === "ground",
      );
    if (!foot.planted || support === undefined) return prepareHumanPart({});
    const goal: IAutoMovieHumanLimbGoal = AutoMovieMotionHumanLeg.goal(
      context.body,
      context.entry.posture,
      props.side,
      foot,
      true,
    );
    return prepareHumanPart({
      tracks: [
        prepareHumanLimbTrack({
          body: context.body,
          limb: `${props.side}Leg`,
          from,
          to,
          command: "AutoMovieMotionHumanFoot.keep",
          ...(context.work === undefined ? {} : { work: context.work }),
          keys: [from, to].map(
            (seconds: number): prepareHumanLimbTrack.IKey => ({
              type: "stop",
              time: seconds,
              goal: { ...goal, rotation: foot.rotation },
              pose: context.entry.pose,
            }),
          ),
        }),
      ],
      contacts: [
        {
          ...support,
          from: from / props.phases.duration,
          to: to / props.phases.duration,
        },
      ],
    });
  }

  /**
   * Raises a planted foot's heel over its ball, or its toes over its heel, by
   * an angle and sets it flat again over a window, the other end staying where
   * it was on the floor.
   *
   * Use it for a rise onto the toes (a reach on tiptoe, the forefoot rocker of
   * a push-off held in place: `point: "ball"`) or a toe tap with the heel down
   * (`point: "heel"`). The foot must enter planted. To turn the foot on the
   * spot use `pivot`; to lift it off the floor, a step
   * (`AutoMovieMotionHumanStep`).
   *
   * `angle` is the rock at its peak, degrees, positive raising the free end.
   * The rock rises from the entry's pitch at `from` to `angle` at `peak` (the
   * window's middle when absent), holds it to `until` (`peak` when absent)
   * and is back at `to`, minimum-jerk on the rise and the fall
   * (`Phases.progress`): a rise onto the toes arriving with a reach, held
   * through its hold, names all four. The held socket keeps the floor point
   * it had at the entry, within the film's slip bound, and the foot keeps its
   * entry heading. A `pivot` of the same foot over the same window replaces
   * the rock there, so rock and turn one foot in turn.
   *
   * Result: a leg track keyed at `from`, `peak`, `until` and `to`, with pass
   * keys between where the turning foot needs them to hold its socket; no
   * event and no default. Skill and seed change nothing here.
   *
   * Source: the heel and forefoot rockers of stance (Perry and Burnfield,
   * Gait Analysis, 2nd ed.).
   *
   * @param context The occurrence's context.
   * @param props The phases, the foot, the fixed point, the angle and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `angle` beyond the
   *   ankle's plantar flexion (`ball`) or dorsiflexion (`heel`) range, with
   *   that range feasible (fix: ask for a smaller angle); `parameter` on
   *   `peak` or `until` when the four instants are out of order or the window
   *   does not run forward; `base` on `side` when the foot does not enter
   *   planted (fix: plant it first).
   */
  export function rock<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IRock<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const ankle: IAutoMovieMotionHumanLimits.IRange | undefined =
      AutoMovieMotionHumanLimits.of(context).joints[`${props.side}Foot`]
        ?.flexion;
    // A heel raised over the ball plantar-flexes the ankle (negative
    // flexion); toes raised over the heel dorsiflex it (positive).
    const room: number =
      ankle === undefined
        ? Infinity
        : props.point === "ball"
          ? -ankle.minimum
          : ankle.maximum;
    if (!(props.angle >= 0 && props.angle <= room))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "angle",
        value: props.angle,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: Number.isFinite(room) ? room : null,
          unit: "degrees",
        },
        reason: `a ${props.angle} degree rock about the ${props.point} is beyond the ankle's ${room.toFixed(0)} degree ${props.point === "ball" ? "plantar flexion" : "dorsiflexion"}`,
        fix: "ask for a smaller angle",
      });
    // Toes up is positive pitch: the heel raised over the ball pitches the
    // toes down, the toes raised over the heel pitch them up.
    const sign: number = props.point === "ball" ? -1 : 1;
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    const peak: number =
      props.peak === undefined ? (from + to) / 2 : props.phases.at(props.peak);
    const until: number =
      props.until === undefined ? peak : props.phases.at(props.until);
    if (!(from <= peak && peak <= until && until <= to && from < to))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: props.until === undefined ? "peak" : "until",
        value: props.until ?? props.peak ?? null,
        reason: `the rock's instants must run from, peak, until, to in order over a window that runs forward`,
        fix: "name a peak and an until inside the window, in order",
      });
    return turned(context, props, {
      command: "AutoMovieMotionHumanFoot.rock",
      axis: "pitch",
      stops: [from, peak, until, to],
      turn: (seconds: number): number =>
        sign *
        props.angle *
        (seconds < peak
          ? AutoMovieMotionHumanPhases.progress({
              value: seconds,
              from,
              to: peak,
            })
          : seconds <= until
            ? 1
            : 1 -
              AutoMovieMotionHumanPhases.progress({
                value: seconds,
                from: until,
                to,
              })),
    });
  }

  /**
   * Turns a planted foot about its ball or heel and holds the turn to the
   * act's end. The chosen socket stays on the floor.
   *
   * Use it for the rear-foot pivot of a rear-hand punch or a throw, the
   * support foot of a round kick, and a turn in place before a step. The foot
   * must enter planted. To raise the heel, use `rock` over another window; to
   * step the foot to a new place, `AutoMovieMotionHumanStep`.
   *
   * `yaw` is the turn at `to` from the entry's heading, degrees about +Y,
   * positive turning the toes outward (away from the body's midline) for
   * either foot, so a left and a right pivot mirror each other. The turn grows
   * on the phases' minimum-jerk progress from `from` to `to` and holds after.
   * The socket keeps its floor point from the entry, within the film's slip
   * bound, and the foot keeps its entry pitch. A `rock` of the same foot over
   * the same window replaces the pivot there.
   *
   * Result: a leg track from `from` to the act's end, keyed at `from`, `to`
   * and the end, with pass keys between where the turning foot needs them to
   * hold its socket; no event and no default. Skill and seed change nothing
   * here.
   *
   * Source: pivoting on the ball of the foot in striking footwork (IBA
   * coaching manual); spin turns on the ball in turning gait (Hase and Stein
   * 1999).
   *
   * @param context The occurrence's context.
   * @param props The phases, the foot, the point, the yaw and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `yaw` beyond the hip's
   *   external (outward) or internal (inward) rotation range, with that range
   *   feasible (fix: turn the pelvis with the foot, `Trunk.turn`, or ask for
   *   less); `parameter` on `to` when the window does not run forward (fix:
   *   end it after `from`); `base` on `side` when the foot does not enter
   *   planted (fix: plant it first).
   */
  export function pivot<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IPivot<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const hip: IAutoMovieMotionHumanLimits.IRange | undefined =
      AutoMovieMotionHumanLimits.of(context).joints[`${props.side}UpperLeg`]
        ?.twist;
    // Positive twist is external rotation, the toes turned outward.
    const minimum: number = hip?.minimum ?? -Infinity;
    const maximum: number = hip?.maximum ?? Infinity;
    if (!(props.yaw >= minimum && props.yaw <= maximum))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "yaw",
        value: props.yaw,
        feasible: {
          kind: "range",
          minimum: Number.isFinite(minimum) ? minimum : null,
          maximum: Number.isFinite(maximum) ? maximum : null,
          unit: "degrees",
        },
        reason: `a ${props.yaw} degree pivot is beyond the hip's rotation range`,
        fix: "turn the pelvis with the foot (Trunk.turn) or ask for less",
      });
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    forward(props.to, from, to);
    // +X is the body's left, so a left foot turns outward with +yaw about +Y
    // and a right foot with -yaw.
    const outward: number = props.side === "left" ? 1 : -1;
    return turned(context, props, {
      command: "AutoMovieMotionHumanFoot.pivot",
      axis: "heading",
      stops: [from, to, props.phases.duration],
      turn: (seconds: number): number =>
        outward * props.yaw * props.phases.share(props.from, props.to, seconds),
    });
  }
}

/*
 * Refuses a window that does not run forward, on the instant that ends it.
 */
function forward(instant: string, from: number, to: number): void {
  if (!(to > from))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: instant,
      reason: `the window ends at ${to.toFixed(3)} s, not after its start at ${from.toFixed(3)} s`,
      fix: "end the window after its start",
    });
}

/*
 * A track's weight keys from an influence: its peak between the ramps and 0
 * at an end a ramp opens or closes, each ramp between two stops and so the
 * minimum-jerk quintic, as the stack weighed an influence
 * (`AutoMovieEngineMotionStack.weight`). Full weight needs no keys.
 */
function ramp(influence: IAutoMovieMotionInfluence): {
  weight?: AutoMovieEngineMotionKeyCurve.IKey[];
} {
  if (influence.rise === 0 && influence.fall === 0 && influence.peak === 1)
    return {};
  const rise: number = Math.min(influence.rise, influence.to - influence.from);
  const fall: number = Math.min(
    influence.fall,
    influence.to - influence.from - rise,
  );
  const keys: AutoMovieEngineMotionKeyCurve.IKey[] = [
    {
      type: "stop",
      time: influence.from,
      value: rise > 0 ? 0 : influence.peak,
    },
    { type: "stop", time: influence.from + rise, value: influence.peak },
    { type: "stop", time: influence.to - fall, value: influence.peak },
    { type: "stop", time: influence.to, value: fall > 0 ? 0 : influence.peak },
  ];
  return {
    weight: keys.filter(
      (key: AutoMovieEngineMotionKeyCurve.IKey, i: number): boolean =>
        i === 0 || key.time > keys[i - 1]!.time,
    ),
  };
}

/*
 * Refuses a planted ankle farther from the hip than the straight leg: the
 * hip's place on the entry pose against the leg's rest length from hip to
 * ankle.
 */
function reachable(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  ankle: IAutoMovieVector3,
): void {
  const hip: IAutoMovieVector3 = poseBones(context.body, context.entry.pose).get(
    `${side}UpperLeg`,
  )!.worldPosition;
  const length: number = AutoMovieEngineVector3.distance(
    context.body.rest.get(`${side}UpperLeg`)!,
    context.body.rest.get(`${side}Foot`)!,
  );
  const distance: number = AutoMovieEngineVector3.distance(hip, ankle);
  if (distance > length)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: distance,
      feasible: { kind: "range", minimum: 0, maximum: length, unit: "metres" },
      reason: `the ${side} ankle would lie ${distance.toFixed(3)} m from the hip, beyond the ${length.toFixed(3)} m leg`,
      fix: "bring the target nearer or move the base first",
    });
}

/*
 * The contact's support: the prop or performer whose site the foot stands
 * on, or the ground.
 */
function support(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionHumanContactWindow.ISupport {
  return target.type === "site"
    ? {
        kind: "prop",
        subject: target.entity ?? context.subject,
        point: target.site,
        carries: false,
      }
    : { kind: "ground" };
}

/*
 * A planted foot turned about one sole socket, as a leg track keyed in the
 * world: the socket kept on its entry floor point, one attitude axis turned
 * by `turn` from the entry's and the other kept at the entry's.
 *
 * Keys stand at the turn's stops. The ankle swings on an arc about the
 * socket, which a curve through two keys follows along their chord, so each
 * turning segment is split by pass keys at equal seconds until the turn
 * between neighbours is at most the angle whose chord sags the film's slip
 * bound at the socket's distance `r` from the ankle, `2 acos(1 - SLIP / r)`
 * (the sagitta of a circular arc). `turn` is read at keys alone.
 */
function turned<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props:
    | IAutoMovieMotionHumanFoot.IRock<Instant>
    | IAutoMovieMotionHumanFoot.IPivot<Instant>,
  turning: ITurning,
): IAutoMovieMotionHumanPreparedPart {
  const foot: IAutoMovieMotionHumanEntryState.IFoot =
    context.entry.feet[props.side];
  if (!foot.planted)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "side",
      value: props.side,
      reason: `the ${props.side} foot does not enter planted`,
      fix: "plant the foot first (the base or Foot.plant) or turn the other foot",
    });
  const offset: IAutoMovieVector3 = humanFootOffset(
    context.body,
    props.side,
    props.point,
  );
  const attitude: { heading: number; pitch: number } = HumanFoot.headingPitch(
    foot.rotation,
  );
  const socket: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    foot.ankle,
    AutoMovieEngineQuaternion.rotateVector(foot.rotation, offset),
  );
  const step: number =
    (2 *
      Math.acos(
        Math.max(
          -1,
          1 -
            AutoMovieEngineFilmTolerance.SLIP /
              AutoMovieEngineVector3.length(offset),
        ),
      ) *
      180) /
    Math.PI;
  const stops: number[] = turning.stops.filter(
    (time: number, i: number): boolean =>
      i === 0 || time > turning.stops[i - 1]!,
  );
  const times: { type: "stop" | "pass"; time: number }[] = stops.flatMap(
    (time: number, i: number): { type: "stop" | "pass"; time: number }[] => {
      if (i === 0) return [{ type: "stop", time }];
      const start: number = stops[i - 1]!;
      const count: number = split(turning, start, time, step);
      return Array.from(
        { length: count },
        (_: unknown, k: number): { type: "stop" | "pass"; time: number } => ({
          type: k === count - 1 ? "stop" : "pass",
          time: start + ((k + 1) * (time - start)) / count,
        }),
      );
    },
  );
  return prepareHumanPart({
    tracks: [
      prepareHumanLimbTrack({
        body: context.body,
        limb: `${props.side}Leg`,
        from: stops[0]!,
        to: stops[stops.length - 1]!,
        command: turning.command,
        ...(context.work === undefined ? {} : { work: context.work }),
        keys: times.map(
          (at: {
            type: "stop" | "pass";
            time: number;
          }): prepareHumanLimbTrack.IKey => {
            const added: number = turning.turn(at.time);
            const rotation: IAutoMovieQuaternion = HumanFootRotation(
              attitude.heading + (turning.axis === "heading" ? added : 0),
              attitude.pitch + (turning.axis === "pitch" ? added : 0),
            );
            return {
              type: at.type,
              time: at.time,
              goal: {
                ...AutoMovieMotionHumanLeg.goal(
                  context.body,
                  context.entry.posture,
                  props.side,
                  {
                    rotation,
                    ankle: AutoMovieEngineVector3.subtract(
                      socket,
                      AutoMovieEngineQuaternion.rotateVector(rotation, offset),
                    ),
                  },
                  true,
                ),
                rotation,
              },
              pose: context.entry.pose,
            };
          },
        ),
      }),
    ],
  });
}

/*
 * The fewest equal pieces of a turning segment, from `start` to `end`
 * seconds, whose neighbouring keys turn at most `step` degrees apart.
 */
function split(
  turning: ITurning,
  start: number,
  end: number,
  step: number,
): number {
  for (let count: number = 1; ; ++count) {
    let within: boolean = true;
    for (let k: number = 0; k < count && within; ++k)
      within =
        Math.abs(
          turning.turn(start + ((k + 1) * (end - start)) / count) -
            turning.turn(start + (k * (end - start)) / count),
        ) <= step;
    if (within) return count;
  }
}

/*
 * How a planted foot turns: the command, the attitude axis turned, the
 * turn's stops, seconds, and the turn at a key's second, degrees.
 */
interface ITurning {
  command: string;
  axis: "heading" | "pitch";
  stops: readonly number[];
  turn: (seconds: number) => number;
}
