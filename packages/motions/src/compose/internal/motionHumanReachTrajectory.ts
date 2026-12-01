import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidSocket,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetPlace,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorFoot,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanEffectorWorn,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLimits } from "../../authoring/AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { humanArmTargetGoal } from "./AutoMovieMotionHumanArmTarget";
import { motionHumanContactFreedom } from "./motionHumanContactFreedom";
import { alignHumanHandSurface } from "../../posture/internal/alignHumanHandSurface";

/*
 * The trajectory of a limb's goal stages, the solver behind
 * `AutoMovieMotionHumanReach`: each effector goal read as the end joint's limb
 * goal at a second, and the stages joined into one goal over the action.
 *
 * A goal's effector frame is the target frame, composed with the goal's
 * offset, turned half a turn about its +Z for a `contact` alignment so the
 * effector's outward +Y faces into the target's +Y and its forward +Z stays the
 * target's. A hand surface's rest normal and forward are turned onto that
 * frame's +Y and +Z (`HumanHand.align`), and the wrist placed so the surface
 * lies on the frame's origin; a held prop's point puts the holding hand where
 * its custody offset at the entry carries the point onto the frame; a foot
 * point does the same with its sole socket for the ankle. Each stage is held
 * from its arrival to its leave, and consecutive stages are joined by the
 * minimum-jerk blend of their limb goals (Flash and Hogan 1985), so the end
 * joint arrives and leaves every held goal at rest and the rate matches at
 * each join.
 */
export namespace motionHumanReachTrajectory {
  /*
   * A limb goal read at a second on the posture so far there.
   */
  export type Read = (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ) => IAutoMovieHumanLimbGoal;

  /*
   * A stretch of the trajectory over which one read holds, from its first second
   * to its last.
   */
  export interface IHold {
    from: number;
    to: number;
    read: Read;

    /*
     * The progress of the move into this hold over its share of time;
     * minimum-jerk when absent.
     */
    progress?: (share: number) => number;
  }

  /*
   * What a goal's read needs besides the goal: the limb, the bend, the hand
   * shape, the hold's opening (a frozen target's reading second), the contact
   * instant (when a partner's reaction delay stops), a distance back along the
   * goal's approach (a setback's or a retreat's start), and the defaults'
   * uses it records.
   */
  export interface IGoal {
    side: AutoMovieHumanSide;
    goal: IAutoMovieMotionHumanEffectorGoal;
    bend?: IAutoMovieMotionHumanReach.IElbow;
    shape: IAutoMovieMotionHumanHand.Shape;
    opening: number;
    contact: number;
    back: number;
    uses: IAutoMovieMotionHumanDefault.IUse[];
    variations: IAutoMovieMotionHumanVariation.IUse[];
  }

  /*
   * An arm goal's read: the wrist goal that puts the hand surface or the held
   * prop's point on the effector frame. With no elbow named, the elbow takes
   * the place of least strain (`IAutoMovieHumanLimbGoal.elbow`), the hanging
   * arm's hint standing in where none is legal.
   * Parameter context: The occurrence's context.
   * Parameter props: The goal and its reading.
   * Returns: The read.
   * Refuses with `parameter` (axis `goal.effector`) for an effector an arm
   * does not carry, and with `affordance` (axis `goal.effector.prop`) for a
   * held prop the arm's hand does not hold at the entry.
   */
  export function arm(
    context: IAutoMovieMotionHumanActionContext,
    props: IGoal,
  ): Read {
    const effector: IAutoMovieMotionHumanEffector = props.goal.effector;
    const frame: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ) => IAutoMovieRigidTransform = effectorFrame(context, props);
    if (effector.type === "hand") {
      const surface: IAutoMovieMotionHumanHand.Surface =
        effector.surface ?? "palm";
      const rest: IAutoMovieMotionHumanHand.IFrame = HumanHand.offset(
        context.body,
        props.side,
        surface,
        props.shape,
      );
      // Like Godot's TwoBoneIK3D::_init_joints, bind the fixed rig geometry
      // separately from the current target frame.
      const align: (world: Pick<IAutoMovieMotionHumanHand.IFrame, "normal" | "forward">) => IAutoMovieQuaternion =
        alignHumanHandSurface.prepare(rest);
      const offset: Readonly<IAutoMovieVector3> = Object.freeze({
        ...rest.point,
      });
      return (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieHumanLimbGoal => {
        const at: IAutoMovieRigidTransform = frame(posture, seconds);
        const rotation: IAutoMovieQuaternion = align({
          normal: AutoMovieEngineQuaternion.rotateVector(at.rotation, UP),
          forward: AutoMovieEngineQuaternion.rotateVector(at.rotation, AHEAD),
        });
        return armGoal(context, props, posture, seconds, {
          surface,
          shape: props.shape,
          point: at.position,
          rotation,
          bend: hint(context, props, posture, seconds),
          offset,
        });
      };
    }
    if (effector.type === "held" || effector.type === "worn") {
      const offset: IAutoMovieRigidTransform = held(
        context,
        props.side,
        effector,
      );
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        offset.rotation,
      );
      const line: IAutoMovieVector3 | undefined =
        effector.type === "held" && effector.axis !== undefined
          ? heldLine(context, props.side, effector.prop, effector.axis)
          : undefined;
      return (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieHumanLimbGoal => {
        const at: IAutoMovieRigidTransform = frame(posture, seconds);
        // The hand's world turn that lays the held point's frame on the
        // effector frame: the frame less the point's turn in the hand.
        const whole: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(at.rotation, inverse),
        );
        // With a held line, only the line is laid on the frame's +Z: the
        // whole frame's turn, corrected by the least turn that brings the
        // line onto +Z, the turn about the line left to the goal's freedom.
        const rotation: IAutoMovieQuaternion =
          line === undefined
            ? whole
            : AutoMovieEngineQuaternion.normalize(
                AutoMovieEngineQuaternion.multiply(
                  onto(
                    AutoMovieEngineQuaternion.rotateVector(whole, line),
                    AutoMovieEngineQuaternion.rotateVector(at.rotation, AHEAD),
                    AutoMovieEngineQuaternion.rotateVector(at.rotation, UP),
                  ),
                  whole,
                ),
              );
        return armGoal(context, props, posture, seconds, {
          surface: "wrist",
          shape: props.shape,
          point: at.position,
          rotation,
          bend: hint(context, props, posture, seconds),
          offset: offset.position,
        });
      };
    }
    if (effector.type === "elbow" || effector.type === "forearm")
      return folded(
        context,
        props,
        "arm",
        effector.type === "forearm" ? (effector.at ?? 0.5) : 0,
        frame,
        (posture: IAutoMovieMotionHumanPosture, seconds: number) =>
          hint(context, props, posture, seconds),
      );
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "goal.effector",
      value: effector.type,
      feasible: {
        kind: "alternatives",
        values: ["hand", "held", "worn", "elbow", "forearm"],
      },
      reason: `an arm's reach puts a hand surface, a held or worn prop's point, the elbow or the forearm on its goal, not the ${effector.type}`,
      fix: "name a hand surface, a held prop's point, the elbow or the forearm as the effector",
    });
  }

  /*
   * A leg goal's read: the ankle goal that lays the foot's named sole point on
   * the effector frame, the knee bent toward its hint ahead of the knee along
   * the posture's heading (`AutoMovieMotionHumanBend.knee`) or toward the
   * named pole.
   * Parameter context: The occurrence's context.
   * Parameter props: The goal and its reading.
   * Returns: The read.
   * Refuses with `parameter` (axis `goal.effector`) for an effector other
   * than a foot, and (axis `knee`) for a bend other than a pole.
   */
  export function leg(
    context: IAutoMovieMotionHumanActionContext,
    props: IGoal,
  ): Read {
    const effector: IAutoMovieMotionHumanEffector = props.goal.effector;
    if (
      effector.type !== "foot" &&
      effector.type !== "knee" &&
      effector.type !== "shin"
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "goal.effector",
        value: effector.type,
        feasible: { kind: "alternatives", values: ["foot", "knee", "shin"] },
        reason: `a leg's reach puts a foot point, the knee or the shin on its goal, not the ${effector.type}`,
        fix: "name a foot point, the knee or the shin as the effector",
      });
    if (props.bend !== undefined && props.bend.type !== "pole")
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "knee",
        value: props.bend.type,
        feasible: { kind: "alternatives", values: ["pole"] },
        reason: "the bend presets and elbow rules place an elbow, not a knee",
        fix: "name a pole the knee bends toward, or leave the knee to the heading",
      });
    const knee = (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieVector3 =>
      props.bend?.type === "pole"
        ? AutoMovieMotionHumanFrame.at(context, {
            target: props.bend.target,
            seconds,
            before: (): IAutoMovieMotionHumanPosture => posture,
          }).position
        : AutoMovieMotionHumanBend.knee(context.body, posture, props.side);
    if (effector.type === "knee" || effector.type === "shin")
      return folded(
        context,
        props,
        "leg",
        effector.type === "shin" ? (effector.at ?? SHIN) : 0,
        effectorFrame(context, props),
        knee,
      );
    const socket: IAutoMovieHumanoidSurfaces.IFrame = soleSocket(
      context,
      props.side,
      effector.point ?? "sole",
    );
    const contact: IAutoMovieVector3 = footLocal(context, props.side, socket);
    const align: (world: Pick<IAutoMovieMotionHumanHand.IFrame, "normal" | "forward">) => IAutoMovieQuaternion =
      alignHumanHandSurface.prepare({
        normal: socket.normal,
        forward: socket.forward ?? AHEAD,
      });
    const frame: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ) => IAutoMovieRigidTransform = effectorFrame(context, props);
    return (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieHumanLimbGoal => {
      const at: IAutoMovieRigidTransform = frame(posture, seconds);
      const rotation: IAutoMovieQuaternion = align({
        normal: AutoMovieEngineQuaternion.rotateVector(at.rotation, UP),
        forward: AutoMovieEngineQuaternion.rotateVector(at.rotation, AHEAD),
      });
      return {
        point: AutoMovieEngineVector3.subtract(
          at.position,
          AutoMovieEngineQuaternion.rotateVector(rotation, contact),
        ),
        rotation,
        bend: knee(posture, seconds),
        contact,
        ...freed(context, props, seconds, at.position, rotation),
      };
    };
  }

  /*
   * The trajectory of holds as one goal over the action: each hold's read inside
   * it, the blend of two neighbours' reads between them by the later hold's
   * progress (minimum-jerk where it states none), the first read before the
   * first and the last read after the last.
   * Parameter holds: The holds, in clock order, none overlapping.
   * Returns: The goal at a second.
   */
  export function trajectory(holds: readonly IHold[]): Read {
    return (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieHumanLimbGoal => {
      if (seconds <= holds[0]!.to) return holds[0]!.read(posture, seconds);
      for (let i: number = 1; i < holds.length; ++i) {
        const hold: IHold = holds[i]!;
        if (seconds < hold.from) {
          const last: IHold = holds[i - 1]!;
          const u: number = (seconds - last.to) / (hold.from - last.to);
          const share: number =
            hold.progress === undefined
              ? AutoMovieEngineMotionSampling.minimumJerkShare(u)
              : hold.progress(u);
          return blend(
            last.read(posture, seconds),
            hold.read(posture, seconds),
            share,
          );
        }
        if (seconds <= hold.to) return hold.read(posture, seconds);
      }
      return holds[holds.length - 1]!.read(posture, seconds);
    };
  }

  /*
   * Two limb goals blended by a share: the points and the bends linearly, the
   * rotations by spherical interpolation, the contacts linearly where both
   * declare one. The elbow rule and the freedom carry over where the two agree.
   * Parameter a: The goal at share 0.
   * Parameter b: The goal at share 1.
   * Parameter share: The share, in [0, 1].
   * Returns: The blended goal.
   */
  export function blend(
    a: IAutoMovieHumanLimbGoal,
    b: IAutoMovieHumanLimbGoal,
    share: number,
  ): IAutoMovieHumanLimbGoal {
    if (share <= 0) return a;
    if (share >= 1) return b;
    const rotation: IAutoMovieQuaternion | undefined =
      a.rotation === undefined || b.rotation === undefined
        ? (b.rotation ?? a.rotation)
        : AutoMovieEngineQuaternion.slerp(a.rotation, b.rotation, share);
    const contact: IAutoMovieVector3 | undefined =
      a.contact === undefined || b.contact === undefined
        ? share < 0.5
          ? a.contact
          : b.contact
        : AutoMovieEngineVector3.lerp(a.contact, b.contact, share);
    return {
      point: AutoMovieEngineVector3.lerp(a.point, b.point, share),
      bend: AutoMovieEngineVector3.lerp(a.bend, b.bend, share),
      ...(rotation === undefined ? {} : { rotation }),
      ...(contact === undefined ? {} : { contact }),
      ...(a.elbow !== undefined && a.elbow === b.elbow
        ? { elbow: a.elbow }
        : {}),
      ...(a.freedom !== undefined &&
      JSON.stringify(a.freedom) === JSON.stringify(b.freedom)
        ? { freedom: a.freedom }
        : {}),
    };
  }

  /*
   * The bone of the performer's own body a target rides (an own link, segment
   * or region, or an offset from one), or none.
   * Parameter context: The occurrence's context.
   * Parameter target: The target.
   * Returns: The bone, or none.
   */
  export function own(
    context: IAutoMovieMotionHumanActionContext,
    target: IAutoMovieMotionFrameTarget,
  ): AutoMovieHumanoidBone | undefined {
    if (target.type === "offset") return own(context, target.of);
    if (
      (target.type === "link" || target.type === "segment") &&
      (target.entity ?? context.subject) === context.subject
    )
      return target.link as AutoMovieHumanoidBone;
    if (
      target.type === "site" &&
      (target.entity ?? context.subject) === context.subject
    )
      return (
        context.body.surfaces.regions as Readonly<
          Record<string, { bone: AutoMovieHumanoidBone } | undefined>
        >
      )[target.site]?.bone;
    return undefined;
  }

  /*
   * Whether a target lies on a performer, the acting one's own body included,
   * whose pose moves it on its own. The reach's recourse reads this to pass
   * over goals on the acting body, which the posture beneath them moves; a
   * goal's reading follows `tracked`.
   * Parameter context: The occurrence's context.
   * Parameter target: The target.
   * Returns: Whether it is live.
   */
  export function live(
    context: IAutoMovieMotionHumanActionContext,
    target: IAutoMovieMotionFrameTarget,
  ): boolean {
    const entity: string | undefined = entityOf(context, target);
    return (
      entity !== undefined &&
      (entity === context.subject || performs(context, entity))
    );
  }

  /*
   * Whether a target is read at every second when its tracking is unstated
   * (`IAutoMovieMotionGoal.track`): one on an entity that moves on its own,
   * a performer (`live`) or a prop with its own motion
   * (`IAutoMovieMotionHumanProp.motion`: a vehicle on its trajectory, a lift, a
   * scene-animated door), whatever is laid on it, a grip on its handle, a
   * palm on its panel, a foot on its deck or a path traced on it. Any other
   * target is read once, at the opening of the window that holds it.
   * Parameter context: The occurrence's context.
   * Parameter target: The target.
   * Returns: Whether it is read at every second.
   */
  export function tracked(
    context: IAutoMovieMotionHumanActionContext,
    target: IAutoMovieMotionFrameTarget,
  ): boolean {
    return live(context, target) || moving(context, target);
  }

  /*
   * The other performer a target reads, whose reaction delay applies, or none.
   * Parameter context: The occurrence's context.
   * Parameter target: The target.
   * Returns: The performer's id, or none.
   */
  export function partner(
    context: IAutoMovieMotionHumanActionContext,
    target: IAutoMovieMotionFrameTarget,
  ): string | undefined {
    const entity: string | undefined = entityOf(context, target);
    return entity !== undefined &&
      entity !== context.subject &&
      performs(context, entity)
      ? entity
      : undefined;
  }
}

/*
 * The world's up, a frame's +Y.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * A frame's forward, its +Z.
 */
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * Half a turn about a frame's own +Z: the turn that opposes an effector's +Y
 * to a target's while keeping its +Z.
 */
const OPPOSED: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };

/*
 * The effector frame of a goal at a second on the posture so far there: the
 * target read live at that second or frozen at the hold's opening, a partner
 * read a reaction delay earlier until the contact instant, composed with the
 * goal's offset, turned to oppose a contact, and moved back along the approach
 * by the read's distance.
 */
function effectorFrame(
  context: IAutoMovieMotionHumanActionContext,
  props: motionHumanReachTrajectory.IGoal,
): (
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
) => IAutoMovieRigidTransform {
  const goal: IAutoMovieMotionHumanEffectorGoal = props.goal;
  const live: boolean =
    goal.track === undefined
      ? motionHumanReachTrajectory.tracked(context, goal.target)
      : goal.track === "live";
  const partner: string | undefined = motionHumanReachTrajectory.partner(
    context,
    goal.target,
  );
  const delay: number =
    partner === undefined || !live
      ? 0
      : (goal.delay ?? reacted(context, partner, props.variations));
  const contact: boolean =
    (goal.align ?? (goal.target.type === "site" ? "contact" : "frame")) ===
    "contact";
  const approach: IAutoMovieVector3 = goal.approach ?? { x: 0, y: -1, z: 0 };
  // The effector's frame in the target's, bound once: the goal's offset, the
  // contact's half turn and the setback along the approach composed in the
  // target's own frame, so a read is one rigid product with the target's
  // frame at its second, as MoveIt binds an attached body's pose in its
  // link's frame and updates only the product (moveit2 5399d2990c18,
  // `moveit_core/robot_state/src/attached_body.cpp`,
  // `AttachedBody::computeTransform`).
  const turn: IAutoMovieQuaternion = goal.offset?.rotation ?? IDENTITY;
  const local: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.subtract(
      goal.offset?.position ?? ORIGIN,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineQuaternion.rotateVector(turn, approach),
        props.back,
      ),
    ),
    rotation: contact
      ? AutoMovieEngineQuaternion.multiply(turn, OPPOSED)
      : turn,
  };
  return (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ): IAutoMovieRigidTransform => {
    const read: number = live ? seconds : props.opening;
    const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      {
        target: goal.target,
        seconds: read,
        before: (): IAutoMovieMotionHumanPosture => posture,
        ...(delay > 0 && read < props.contact ? { delay } : {}),
      },
    );
    return {
      position: AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, local.position),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(frame.rotation, local.rotation),
      ),
    };
  };
}

/*
 * No turn.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * The origin.
 */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * Whether a target lies on a prop that moves on its own
 * (`IAutoMovieMotionHumanProp.motion`). Its authored motion supplies the frame
 * before any grip or carry can supply one (`HumanPerformanceHold`) and
 * prevents a rest certificate (`HumanPerformanceRest`), so a goal's bound
 * offset stays local to the target and is carried by that motion.
 */
function moving(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): boolean {
  const entity: string | undefined = entityOf(context, target);
  if (entity === undefined) return false;
  try {
    return context.prop(entity).prop.motion !== undefined;
  } catch {
    return false;
  }
}

/*
 * An arm's limb goal from its hand target: the wrist placed for the surface,
 * the elbow by its rule (the least strain where the law names none; a level
 * upper arm or forearm placed by the bend law for the goal's wrist), and the
 * goal's freedom.
 */
function armGoal(
  context: IAutoMovieMotionHumanActionContext,
  props: motionHumanReachTrajectory.IGoal,
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
  target: Omit<IAutoMovieMotionHumanArmTarget.ITarget, "curl">,
): IAutoMovieHumanLimbGoal {
  const goal: IAutoMovieHumanLimbGoal = humanArmTargetGoal(
    context.body,
    props.side,
    target,
  );
  const rule: IAutoMovieMotionHumanReach.IElbow["type"] | undefined =
    props.bend?.type;
  if (rule === "level" || rule === "forearmLevel") {
    const request: IAutoMovieMotionHumanBend.ISolve = {
      body: context.body,
      posture,
      side: props.side,
      point: goal.point,
      ...(goal.rotation === undefined ? {} : { rotation: goal.rotation }),
    };
    return {
      ...goal,
      bend:
        rule === "level"
          ? AutoMovieMotionHumanBend.level(request)
          : AutoMovieMotionHumanBend.forearmLevel(request),
      elbow: "placed",
      ...rested(context, props),
      ...freed(context, props, seconds, target.point, target.rotation),
    };
  }
  return {
    ...goal,
    ...(rule === undefined || rule === "strain"
      ? { elbow: "strain" as const }
      : {}),
    ...rested(context, props),
    ...freed(context, props, seconds, target.point, target.rotation),
  };
}

/*
 * The performer's own segment a hand goal lays the hand on, declared as its
 * rest (`IAutoMovieHumanLimbGoal.restsOwn`) so the hand's placement on it is
 * not read as a collision; none for any other target.
 */
function rested(
  context: IAutoMovieMotionHumanActionContext,
  props: motionHumanReachTrajectory.IGoal,
): { restsOwn?: IAutoMovieHumanLimbGoal.OwnRests } {
  const bone: AutoMovieHumanoidBone | undefined = motionHumanReachTrajectory.own(
    context,
    props.goal.target,
  );
  return bone === undefined ? {} : { restsOwn: [bone] };
}

/*
 * The goal's freedom as the planners read it at a second: a path resolved
 * into the cylinder it is then (`motionHumanContactFreedom`), any other as
 * authored, none when the goal states none.
 */
function freed(
  context: IAutoMovieMotionHumanActionContext,
  props: motionHumanReachTrajectory.IGoal,
  seconds: number,
  contact: IAutoMovieVector3,
  hand: IAutoMovieQuaternion,
): { freedom?: IAutoMovieMotionContactFreedom } {
  const freedom: IAutoMovieMotionContactFreedom | undefined =
    motionHumanContactFreedom(
      context,
      props.goal.freedom,
      seconds,
      contact,
      hand,
    );
  return freedom === undefined ? {} : { freedom };
}

/*
 * A middle-joint goal's read (an elbow, a forearm's point, a knee or a shin's
 * point laid on the effector frame). The elbow and the knee fold the limb at
 * the middle joint's flexion range end (`AutoMovieMotionHumanLimits`), as a
 * strike with the elbow or the knee folds the distal segment fully behind the
 * striking joint; a forearm's or a shin's point lands with the limb near its
 * extension, flexed by the reach margin's least flexion (the defaults'
 * `reach.margin`), as a forearm smash or a round kick's shin lands. The fold
 * lies in the
 * plane through the root joint (the shoulder or the hip), the middle joint
 * and the bend's hint, the distal segment folding away from the hint, the side
 * the joint points to. A point `share` along the distal segment sets the
 * middle joint back from it by that share of the segment, the fold read once
 * more from there. The end joint's goal is the folded segment's end, and the bend
 * is the middle joint's own place, so the solve bends the limb onto it. The
 * root joint and the hint are read on the posture so far at each second.
 */
function folded(
  context: IAutoMovieMotionHumanActionContext,
  props: motionHumanReachTrajectory.IGoal,
  limb: "arm" | "leg",
  share: number,
  frame: (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ) => IAutoMovieRigidTransform,
  toward: (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ) => IAutoMovieVector3,
): motionHumanReachTrajectory.Read {
  const side: AutoMovieHumanSide = props.side;
  const lower: number =
    limb === "arm" ? context.body.measure.forearm : context.body.measure.shank;
  const middle: AutoMovieHumanoidBone =
    limb === "arm" ? `${side}LowerArm` : `${side}LowerLeg`;
  const root: AutoMovieHumanoidBone =
    limb === "arm" ? `${side}UpperArm` : `${side}UpperLeg`;
  const flexion: number = (() => {
    if (share === 0)
      return (
        AutoMovieMotionHumanLimits.of(context).joints[middle]?.flexion
          ?.maximum ?? 0
      );
    const least: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "reach.margin" });
    props.uses.push(least.use);
    return least.value;
  })();
  const fold: number = (flexion * Math.PI) / 180;
  const axial: number = Math.cos(fold);
  const lateral: number = Math.sin(fold);
  return (
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
  ): IAutoMovieHumanLimbGoal => {
    const at: IAutoMovieVector3 = frame(posture, seconds).position;
    const shoulder: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
      target: { type: "link", link: root },
      seconds,
      before: (): IAutoMovieMotionHumanPosture => posture,
    }).position;
    const pole: IAutoMovieVector3 = toward(posture, seconds);
    // The distal segment's direction with the middle joint at `joint`: the
    // upper segment's line turned by the fold, away from the hint.
    function distal(joint: IAutoMovieVector3): IAutoMovieVector3 {
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(joint, shoulder),
      );
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        pole,
        joint,
      );
      const square: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        offset,
        AutoMovieEngineVector3.scale(
          along,
          AutoMovieEngineVector3.dot(offset, along),
        ),
      );
      // A hint on the upper segment's line names no side: fold downward.
      const away: IAutoMovieVector3 =
        AutoMovieEngineVector3.length(square) > 1e-9
          ? AutoMovieEngineVector3.normalize(
              AutoMovieEngineVector3.scale(square, -1),
            )
          : AutoMovieEngineVector3.normalize(
              AutoMovieEngineVector3.subtract(
                DOWN,
                AutoMovieEngineVector3.scale(
                  along,
                  AutoMovieEngineVector3.dot(DOWN, along),
                ),
              ),
            );
      return AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(along, axial),
        AutoMovieEngineVector3.scale(away, lateral),
      );
    }
    let joint: IAutoMovieVector3 = at;
    let direction: IAutoMovieVector3 = distal(joint);
    if (share > 0) {
      joint = AutoMovieEngineVector3.subtract(
        at,
        AutoMovieEngineVector3.scale(direction, share * lower),
      );
      direction = distal(joint);
    }
    return {
      point: AutoMovieEngineVector3.add(
        joint,
        AutoMovieEngineVector3.scale(direction, lower),
      ),
      bend: joint,
    };
  };
}

/*
 * Where a shin strikes when its effector names no share: seven tenths of the
 * way from the knee to the ankle, the round kick's lower shin
 * (`IAutoMovieMotionHumanEffectorShin.at`).
 */
const SHIN: number = 0.7;

/*
 * Straight down, the fold's side when the hint names none.
 */
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

/*
 * The elbow's hint at a second: the named preset's place, the pole's origin,
 * or the hanging arm's place for an elbow placed by a rule.
 */
function hint(
  context: IAutoMovieMotionHumanActionContext,
  props: motionHumanReachTrajectory.IGoal,
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
): IAutoMovieVector3 {
  if (props.bend?.type === "preset")
    return AutoMovieMotionHumanBend.arm(
      context.body,
      posture,
      props.side,
      props.bend.preset,
    );
  if (props.bend?.type === "pole")
    return AutoMovieMotionHumanFrame.at(context, {
      target: props.bend.target,
      seconds,
      before: (): IAutoMovieMotionHumanPosture => posture,
    }).position;
  return AutoMovieMotionHumanBend.hang(context.body, posture, props.side);
}

/*
 * A held or worn prop's point in the arm's hand frame at the entry: the
 * custody or wear offset composed with the point's frame on the prop, so the
 * hand moves by its inverse. A prop worn on the forearm (a strapped shield)
 * is carried through the hand as the entry's wrist holds it. Refused for a
 * prop the arm's hand does not hold, or the arm's hand or forearm does not
 * wear.
 */
function held(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  effector:
    | IAutoMovieMotionHumanEffectorHeld
    | IAutoMovieMotionHumanEffectorWorn,
): IAutoMovieRigidTransform {
  if (effector.type === "held" && context.entry.holds[side] !== effector.prop)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "goal.effector.prop",
      value: effector.prop,
      reason: `the ${side} hand does not hold ${effector.prop} as the action begins, so its point cannot lead the reach`,
      fix: "take hold of the prop with this hand in an earlier action, or reach with the hand that holds it",
    });
  if (effector.type === "worn" && !wears(context, side, effector.prop))
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "goal.effector.prop",
      value: effector.prop,
      reason: `${effector.prop} is not worn on the ${side} hand or forearm, so its point cannot lead the ${side} arm's reach`,
      fix: "wear the prop on this arm in an earlier action, or reach with the arm that wears it",
    });
  // The hand as the entry displays it, the pose the prop's displayed frame
  // was carried on: the entry posture leaves out arms a custody displays.
  const bone: AutoMovieHumanoidBone = `${side}Hand`;
  const shown: IAutoMovieResolvedBone = poseBones(
    context.body,
    context.entry.pose,
    undefined,
    new Set<AutoMovieHumanoidBone>([bone]),
  ).get(bone)!;
  const hand: IAutoMovieRigidTransform = {
    position: shown.worldPosition,
    rotation: shown.worldRotation,
  };
  const point: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    context,
    {
      target:
        effector.site === undefined
          ? { type: "root", entity: effector.prop }
          : { type: "site", entity: effector.prop, site: effector.site },
      seconds: 0,
    },
  );
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hand.rotation,
  );
  return {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point.position, hand.position),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(inverse, point.rotation),
    ),
  };
}

/*
 * A held prop's line from one site to another, a unit vector in the holding
 * hand's frame at the entry.
 */
function heldLine(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  prop: string,
  axis: IAutoMovieMotionHumanEffector.IAxis,
): IAutoMovieVector3 {
  function site(id: string): IAutoMovieVector3 {
    return AutoMovieMotionHumanFrame.at(context, {
      target: { type: "site", entity: prop, site: id },
      seconds: 0,
    }).position;
  }
  const hand: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "link", link: `${side}Hand` },
    seconds: 0,
  });
  return AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(hand.rotation),
      AutoMovieEngineVector3.subtract(site(axis.to), site(axis.from)),
    ),
  );
}

/*
 * The least turn that takes one unit direction onto another; half a turn
 * about the given perpendicular when they are opposed.
 */
function onto(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  perpendicular: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(from, to);
  const sine: number = AutoMovieEngineVector3.length(cross);
  const cosine: number = AutoMovieEngineVector3.dot(from, to);
  if (sine <= 1e-12)
    return cosine > 0
      ? AutoMovieEngineQuaternion.identity()
      : AutoMovieEngineQuaternion.fromAxisAngle(perpendicular, 180);
  return AutoMovieEngineQuaternion.fromAxisAngle(
    AutoMovieEngineVector3.scale(cross, 1 / sine),
    (Math.atan2(sine, cosine) * 180) / Math.PI,
  );
}

/*
 * Whether the performer wears a prop on an arm's hand or forearm.
 */
function wears(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  prop: string,
): boolean {
  let worn: IAutoMovieMotionHumanProp.IWorn | undefined;
  try {
    worn = context.prop(prop).prop.worn;
  } catch {
    return false;
  }
  return (
    worn !== undefined &&
    worn.subject === context.subject &&
    (worn.bone === `${side}Hand` || worn.bone === `${side}LowerArm`)
  );
}

/*
 * A foot's sole socket by its point name.
 */
function soleSocket(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  point: NonNullable<IAutoMovieMotionHumanEffectorFoot["point"]>,
): IAutoMovieHumanoidSurfaces.IFrame {
  const name: AutoMovieHumanoidSocket = `${point}${side === "left" ? "Left" : "Right"}`;
  return context.body.surfaces.sockets[name];
}

/*
 * A sole socket's point relative to the ankle, in the foot's rest frame: on
 * the foot as given, on the toes carried by the toes' joint's rest offset from
 * the ankle (the canonical rig rests unrotated).
 */
function footLocal(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  socket: IAutoMovieHumanoidSurfaces.IFrame,
): IAutoMovieVector3 {
  const foot: AutoMovieHumanoidBone = `${side}Foot`;
  if (socket.bone === foot) return socket.point;
  const ankle: IAutoMovieVector3 | undefined = context.body.rest.get(foot);
  const joint: IAutoMovieVector3 | undefined = context.body.rest.get(
    socket.bone,
  );
  if (ankle === undefined || joint === undefined) return socket.point;
  return AutoMovieEngineVector3.add(
    socket.point,
    AutoMovieEngineVector3.subtract(joint, ankle),
  );
}

/*
 * The entity a target names through any offsets, the acting performer for
 * its own root, link, site or segment, or none for a world frame, a place, a
 * surface or a held prop.
 */
function entityOf(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): string | undefined {
  if (target.type === "offset") return entityOf(context, target.of);
  if (
    target.type === "site" ||
    target.type === "root" ||
    target.type === "link" ||
    target.type === "segment"
  )
    return target.entity ?? context.subject;
  // A place on the performer's own body is read on its posture so far, so it
  // rides that body as a site does.
  if (target.type === "place" && BODY_PLACES.has(target.name))
    return context.subject;
  return undefined;
}

/*
 * The places of `IAutoMovieMotionFrameTargetPlace` that lie on the
 * performer's own body, read on its posture so far.
 */
const BODY_PLACES: ReadonlySet<IAutoMovieMotionFrameTargetPlace["name"]> =
  new Set<IAutoMovieMotionFrameTargetPlace["name"]>([
    "clasp",
    "behindHead",
    "chinOnFists",
    "aboveKnee",
  ]);

/*
 * Whether the context knows an id as a performer.
 */
function performs(
  context: IAutoMovieMotionHumanActionContext,
  id: string,
): boolean {
  try {
    context.performer(id);
    return true;
  } catch {
    return false;
  }
}

/*
 * A partner's reaction delay for this occurrence: the performer's seeded draw
 * of the generic reaction range (`AutoMovieMotionHumanVariation.reaction`)
 * keyed by the partner it watches, its reading recorded. Every goal that
 * tracks the same partner answers the same seen movement and so takes the
 * same delay. It moves only the pre-contact read of a live partner target;
 * every refusal is judged on the nominal goal, so none depends on it.
 */
function reacted(
  context: IAutoMovieMotionHumanActionContext,
  partner: string,
  variations: IAutoMovieMotionHumanVariation.IUse[],
): number {
  const reaction: IAutoMovieMotionHumanVariation.IReacted =
    AutoMovieMotionHumanVariation.reaction(context, { stimulus: partner });
  variations.push(...reaction.uses);
  return reaction.seconds;
}
