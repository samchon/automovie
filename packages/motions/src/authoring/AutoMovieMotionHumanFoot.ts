import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionInfluence,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanLeg } from "../compose/internal/AutoMovieMotionHumanLeg";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanFoot } from "../posture/internal/HumanFoot";
import { poseBones } from "../posture/internal/poseBones";
import { resolveHumanPosture } from "../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLimits } from "./AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Places a foot: planted on a surface bearing on a point, rocked about its
 * ball or heel (the forefoot and heel rockers, Perry and Burnfield), or turned
 * about the vertical through its ball or heel. Each is a `contact`-stage
 * modifier on the leg's channel, so the foot is re-asserted after every other
 * stage and a lean, a look or a balance shift never drags it.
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
    return HumanFoot.offset(body, side, point, toes);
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
    return HumanFoot.point(
      body,
      props.side,
      props.point,
      props.foot,
      props.toes ?? 0,
    );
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
    return HumanFoot.rotation(heading, pitch, roll);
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
   * `frozen` plant (the default) reads the target once at `from`; a `live`
   * plant reads it at every second, for a moving deck, a pedal or a
   * partner's thigh. The modifier blends onto the site over the phases'
   * default opening ramp, holds fully between, and blends off by `to`. The
   * plan's contacts gain a `plant` of the foot over the window, on the prop
   * the target names or on the ground. `freedom` is carried by the contact
   * reader of the target's prop; the foot itself holds the whole frame.
   *
   * Skill and seed change nothing here: where a foot goes is the law's choice.
   *
   * Source: foot placement as a two-link leg solved to a surface point with
   * the sole aligned to the surface (Perry and Burnfield, Gait Analysis, 2nd
   * ed., the foot's rockers).
   *
   * @param context The occurrence's context.
   * @param props The phases, the foot, the surface, the bearing point and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `target` when the hip at
   *   `from` lies farther from the planted ankle than the straight leg
   *   (fix: bring the target nearer or move the base first).
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function plant<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IPlant<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    const limb: Limb = `${props.side}Leg`;
    const offset: IAutoMovieVector3 = HumanFoot.offset(
      context.body,
      props.side,
      props.point ?? "sole",
    );
    const placement = (
      frame: IAutoMovieRigidTransform,
    ): IAutoMovieMotionHumanFoot.IPlacement => ({
      ankle: AutoMovieEngineVector3.subtract(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, offset),
      ),
      rotation: frame.rotation,
    });
    const live: boolean = props.track === "live";
    let frozen: IAutoMovieMotionHumanFoot.IPlacement | undefined;
    const modifier: IAutoMovieMotionHumanModifier = {
      name: `foot.plant ${props.side} ${props.from}-${props.to}`,
      stage: "contact",
      channels: [limb],
      influence: props.phases.influence({ from: props.from, to: props.to }),
      prepare: (prepare: IAutoMovieMotionHumanModifier.IPrepare): void => {
        const at: IAutoMovieMotionHumanFoot.IPlacement = placement(
          AutoMovieMotionHumanFrame.at(context, {
            target: props.target,
            seconds: from,
            before: prepare.before,
          }),
        );
        reachable(context, props.side, at.ankle, from, prepare.before);
        frozen = live ? undefined : at;
      },
      write: (
        write: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture =>
        planted(
          context,
          write.posture,
          props.side,
          frozen ??
            placement(
              AutoMovieMotionHumanFrame.at(context, {
                target: props.target,
                seconds: write.seconds,
                before: write.before,
              }),
            ),
        ),
    };
    return {
      ...EMPTY,
      modifiers: [modifier],
      contacts: [
        {
          part: `${props.side}Foot`,
          kind: "plant",
          support: support(context, props.target),
          from: from / props.phases.duration,
          to: to / props.phases.duration,
        },
      ],
    };
  }

  /**
   * Keeps a foot's existing floor plant until a named release.
   *
   * Use this when an action starts from its predecessor's displayed foot
   * pose, such as before take-off. The ankle and rotation stay fixed in world
   * space from `start` to `to`. The part reuses the entry's ground contact
   * and adds no contact when the foot enters unplanted or on a prop. Use
   * `plant` to establish a new contact or to follow a moving support.
   *
   * The contact modifier rewrites the leg's goal after the other stages so
   * the leg fits the held foot as the body moves. Skill and seed leave the
   * foot's placement fixed. The leg is a two-link fit as in {@link plant}.
   *
   * @param context The occurrence's context.
   * @param props The phases, the foot and its release instant.
   * @returns The part and its inherited ground contact.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `to` if it does not
   *   follow `start`; choose a later release instant.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function keep<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IKeep<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const influence: IAutoMovieMotionInfluence = props.phases.influence({
      from: "start",
      to: props.to,
      rise: 0,
      fall: 0,
    });
    const foot: IAutoMovieMotionHumanEntryState.IFoot =
      context.entry.feet[props.side];
    const support: IAutoMovieMotionHumanEntryState.ISupport | undefined =
      context.entry.supports.find(
        (entry: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          entry.part === `${props.side}Foot` &&
          entry.kind === "plant" &&
          entry.support.kind === "ground",
      );
    if (!foot.planted || support === undefined) return EMPTY;

    const limb: Limb = `${props.side}Leg`;
    const goal: ReturnType<typeof AutoMovieMotionHumanLeg.prepareGoal> =
      AutoMovieMotionHumanLeg.prepareGoal(context.body, props.side, foot, true);
    return {
      ...EMPTY,
      modifiers: [
        {
          name: `foot.keep ${props.side} ${props.to}`,
          stage: "contact",
          channels: [limb],
          influence,
          write: ({ posture }: IAutoMovieMotionHumanModifier.IWrite): IAutoMovieMotionHumanPosture => ({
            ...posture,
            limbs: { ...posture.limbs, [limb]: goal(posture) },
          }),
        },
      ],
      contacts: [
        { ...support, from: 0, to: influence.to / props.phases.duration },
      ],
    };
  }

  /**
   * Raises a planted foot's heel over its ball, or its toes over its heel, by
   * an angle and sets it flat again over a window, the other end staying where
   * it was on the floor.
   *
   * Use it for a rise onto the toes (a reach on tiptoe, the forefoot rocker of
   * a push-off held in place: `point: "ball"`) or a toe tap with the heel down
   * (`point: "heel"`). The foot must already be planted, by the base or by
   * `plant`. To turn the foot on the spot use `pivot`; to lift it off the
   * floor, a step (`AutoMovieMotionHumanStep`).
   *
   * `angle` is the rock at its peak, degrees, positive raising the free end.
   * The rock rises from flat at `from` to `angle` at `peak` (the window's
   * middle when absent), holds it to `until` (`peak` when absent) and is back
   * flat at `to`, minimum-jerk on the rise and the fall (`Phases.progress`):
   * a rise onto the toes arriving with a reach, held through its hold, names
   * all four. The held socket keeps the floor point it had at `from`. A
   * simultaneous `pivot` about that socket changes heading while the rock
   * sets pitch. This operation emits no events and reads no defaults.
   *
   * Skill and seed change nothing here.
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
   *   `peak` or `until` when the four instants are out of order; `base` on
   *   `side` when the foot has no placement at `from` (fix: plant it first).
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function rock<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IRock<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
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
    if (!(from <= peak && peak <= until && until <= to))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: props.until === undefined ? "peak" : "until",
        value: props.until ?? props.peak ?? null,
        reason: `the rock's instants must run from, peak, until, to in order`,
        fix: "name a peak and an until inside the window, in order",
      });
    return turned(
      context,
      props,
      {
        from,
        to,
        rise: 0,
        fall: 0,
        peak: 1,
      },
      `foot.rock ${props.side} ${props.from}-${props.to}`,
      "pitch",
      (seconds: number): number =>
        sign *
        props.angle *
        (seconds <= peak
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
    );
  }

  /**
   * Turns a planted foot about its ball or heel and holds the turn to the
   * act's end. The chosen socket stays on the floor.
   *
   * Use it for the rear-foot pivot of a rear-hand punch or a throw, the
   * support foot of a round kick, and a turn in place before a step. The foot
   * must already be planted. To raise the heel as well, add `rock` on the
   * same window; to step the foot to a new place, `AutoMovieMotionHumanStep`.
   *
   * `yaw` is the turn at `to`, degrees about +Y, positive turning the toes
   * outward (away from the body's midline) for either foot, so a left and a
   * right pivot mirror each other. The turn grows on the phases' minimum-jerk
   * progress from `from` to `to` and holds after. The socket keeps its floor
   * point from `from`. A `rock` about the same socket can raise or lower the
   * free end while the pivot turns. This emits no events and reads no defaults.
   *
   * Skill and seed change nothing here.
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
   *   less); `base` on `side` when the foot has no placement at `from` (fix:
   *   plant it first).
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function pivot<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFoot.IPivot<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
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
    // +X is the body's left, so a left foot turns outward with +yaw about +Y
    // and a right foot with -yaw.
    const outward: number = props.side === "left" ? 1 : -1;
    return turned(
      context,
      props,
      {
        from: props.phases.at(props.from),
        to: props.phases.duration,
        rise: 0,
        fall: 0,
        peak: 1,
      },
      `foot.pivot ${props.side} ${props.from}-${props.to}`,
      "heading",
      (seconds: number): number =>
        outward * props.yaw * props.phases.share(props.from, props.to, seconds),
    );
  }
}

/*
 * A leg's channel.
 */
type Limb = "leftLeg" | "rightLeg";

/*
 * The fields of a part no Foot command fills.
 */
const EMPTY: IAutoMovieMotionHumanAuthoring.IPart = {
  primitives: [],
  modifiers: [],
  events: [],
  claims: [],
  defaults: [],
  leans: [],
  attachments: [],
};

/*
 * The posture with a leg's goal on a planted placement.
 */
function planted(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  placement: IAutoMovieMotionHumanFoot.IPlacement,
): IAutoMovieMotionHumanPosture {
  return {
    ...posture,
    limbs: {
      ...posture.limbs,
      [`${side}Leg`]: AutoMovieMotionHumanLeg.goal(
        context.body,
        posture,
        side,
        placement,
        true,
      ),
    },
  };
}

/*
 * Refuses a planted ankle farther from the hip than the straight leg: the
 * hip's place at `seconds` on the posture so far against the leg's rest
 * length from hip to ankle.
 */
function reachable(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  ankle: IAutoMovieVector3,
  seconds: number,
  before: (seconds: number) => IAutoMovieMotionHumanPosture,
): void {
  const hip: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "link", link: `${side}UpperLeg` },
    seconds,
    before,
  }).position;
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
 * Turn one axis about a socket fixed at the window's opening. Keep the other
 * axis from the current stack so a pivot and a rocker can share that socket.
 */
function turned<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props:
    | IAutoMovieMotionHumanFoot.IRock<Instant>
    | IAutoMovieMotionHumanFoot.IPivot<Instant>,
  influence: IAutoMovieMotionInfluence,
  name: string,
  axis: "heading" | "pitch",
  turn: (seconds: number) => number,
): IAutoMovieMotionHumanAuthoring.IPart {
  const limb: Limb = `${props.side}Leg`;
  const from: number = props.phases.at(props.from);
  const offset: IAutoMovieVector3 = HumanFoot.offset(
    context.body,
    props.side,
    props.point,
  );
  let start:
    | { contact: IAutoMovieVector3; heading: number; pitch: number }
    | undefined;
  const modifier: IAutoMovieMotionHumanModifier = {
    name,
    stage: "contact",
    channels: [limb],
    influence,
    prepare: (prepare: IAutoMovieMotionHumanModifier.IPrepare): void => {
      const goal: IAutoMovieHumanLimbGoal | undefined =
        prepare.before(from).limbs[limb];
      if (goal?.rotation === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "base",
          axis: "side",
          value: props.side,
          reason: `the ${props.side} foot is not planted at ${props.from}`,
          fix: "plant the foot first (the base or Foot.plant) or turn the other foot",
        });
      const direction: ReturnType<typeof HumanFoot.headingPitch> =
        HumanFoot.headingPitch(goal.rotation);
      start = {
        heading: direction.heading,
        pitch: direction.pitch,
        contact: AutoMovieEngineVector3.add(
          goal.point,
          AutoMovieEngineQuaternion.rotateVector(goal.rotation, offset),
        ),
      };
    },
    write: (
      write: IAutoMovieMotionHumanModifier.IWrite,
    ): IAutoMovieMotionHumanPosture => {
      const before: IAutoMovieQuaternion | undefined =
        write.posture.limbs[limb]?.rotation;
      const added: number = turn(write.seconds);
      const heading: number =
        axis === "heading"
          ? start!.heading + added
          : before === undefined
            ? start!.heading
            : HumanFoot.heading(before);
      const pitch: number =
        axis === "pitch"
          ? start!.pitch + added
          : before === undefined
            ? start!.pitch
            : HumanFoot.pitch(before);
      const rotation: IAutoMovieQuaternion = HumanFoot.rotation(heading, pitch);
      return planted(context, write.posture, props.side, {
        rotation,
        ankle: AutoMovieEngineVector3.subtract(
          start!.contact,
          AutoMovieEngineQuaternion.rotateVector(rotation, offset),
        ),
      });
    },
  };
  return { ...EMPTY, modifiers: [modifier] };
}
