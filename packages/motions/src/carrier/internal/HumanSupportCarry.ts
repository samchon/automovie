import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupportAim,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieMotionHumanSupportFrame,
  IAutoMovieMotionPropLaunch,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportAim } from "./HumanSupportAim";
import { HumanSupportFrame } from "./HumanSupportFrame";

/*
 * The one owner of goals in a moving support's frame: a posture planned in the
 * world at an action's start, expressed in the support's frame there and
 * carried back to the world at every second by the support's rigid motion since
 * then. A stance on a cart's bed, a bow held on its target from a cantering
 * horse and a carbine presented from a moving car all plan once at their start
 * and are carried this way, so a goal on the support stays on it and the plan
 * stays a pure function of its seconds.
 *
 * The carry is the rigid transform `D(t) = F(t) F(start)^-1` of the support's
 * frame `F`: a point `p` goes to `F(t) F(start)^-1 p`, a rotation is turned by
 * the support's turn, and the heading by that turn's yaw about the vertical. A
 * goal attached to a bone (`HumanPosture.IGoal.on`) rides its bone already and
 * is left alone. On the ground the carry is the identity, so nothing changes
 * there.
 */
export namespace HumanSupportCarry {
  /*
   * Bind a fixed posture transform to both full and selective plan reads.
   */
  export function transformPosture(
    plan: Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture">,
    transform: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ) => IAutoMovieMotionHumanPosture,
  ): Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture"> {
    function transformed(
      read: IAutoMovieMotionHumanActionPlan.Read,
    ): IAutoMovieMotionHumanActionPlan.Read {
      return (t, projection, evaluation) =>
        transform(read(t, projection, evaluation), t);
    }
    return {
      posture: transformed(plan.posture),
      ...(plan.preparePosture === undefined
        ? {}
        : {
            preparePosture: (channels) =>
              transformed(plan.preparePosture!(channels)),
          }),
    };
  }

  /*
   * The carry from a start to a second of a support whose frame a function
   * gives. A carried rider's travel is the support's, so a ride takes no pace or
   * skill of its own: the vehicle or animal owns the clock, and only the rider's
   * own free limbs and stance follow the laws that perform them.
   * Parameter origin: The support's world frame at the film second the posture
   * was planned at.
   * Parameter frame: The support's world frame at a film second.
   * Returns: A reader of the carry to a film second, taking the frame already
   * read at that second when its caller holds it.
   */
  export function prepareOf(
    origin: IAutoMovieRigidTransform,
    frame: (t: number) => IAutoMovieRigidTransform,
  ): (
    t: number,
    read?: IAutoMovieRigidTransform,
  ) => IAutoMovieMotionHumanSupportCarry.ICarry {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      origin.rotation,
    );
    return (
      t: number,
      read?: IAutoMovieRigidTransform,
    ): IAutoMovieMotionHumanSupportCarry.ICarry => {
      const current: IAutoMovieRigidTransform = read ?? frame(t);
      const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(current.rotation, inverse),
      );
      return {
        point: (p: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(
            current.position,
            AutoMovieEngineQuaternion.rotateVector(
              turn,
              AutoMovieEngineVector3.subtract(p, origin.position),
            ),
          ),
        turn,
        yaw: yawOf(turn),
      };
    };
  }

  /*
   * Blend the rigid carries that share a staging frame at entry. End weights
   * preserve the exact source or destination carry. Intermediate weights
   * interpolate the carried anchor and take the shortest turn.
   * Parameter from: The current support's carry from entry.
   * Parameter to: The next support's carry from the same entry.
   * Parameter anchor: An entry-world point near the goals being carried, metres.
   * Parameter weight: The destination weight from zero to one.
   * Returns: A rigid carry of points, turns and headings.
   */
  export function blend(
    from: IAutoMovieMotionHumanSupportCarry.ICarry,
    to: IAutoMovieMotionHumanSupportCarry.ICarry,
    anchor: IAutoMovieVector3,
    weight: number,
  ): IAutoMovieMotionHumanSupportCarry.ICarry {
    if (weight === 0) return from;
    if (weight === 1) return to;
    const carriedAnchor: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      from.point(anchor),
      to.point(anchor),
    )(weight);
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(
      from.turn,
      to.turn,
    )(weight);
    return {
      point: (p: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          carriedAnchor,
          AutoMovieEngineQuaternion.rotateVector(
            turn,
            AutoMovieEngineVector3.subtract(p, anchor),
          ),
        ),
      turn,
      yaw: yawOf(turn),
    };
  }

  /*
   * A posture carried: its root, its heading and every limb goal not attached
   * to a bone moved by the carry; joint angles are the body's own and stay.
   * Contacts and task-limit points are end-joint-local offsets and remain
   * unchanged by the world's rigid motion.
   * Parameter carry: The carry.
   * Parameter posture: The posture planned at the start.
   * Returns: The carried posture.
   */
  export function posture(
    carry: IAutoMovieMotionHumanSupportCarry.ICarry,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture {
    // A goal attached to a bone rides it already; a goal the posture lacks stays
    // lacking.
    const carried = (
      goal: IAutoMovieHumanLimbGoal,
    ): IAutoMovieHumanLimbGoal =>
      goal.on !== undefined
        ? goal
        : {
            ...goal,
            point: carry.point(goal.point),
            bend: carry.point(goal.bend),
            ...(goal.rotation === undefined
              ? {}
              : {
                  rotation: AutoMovieEngineQuaternion.normalize(
                    AutoMovieEngineQuaternion.multiply(carry.turn, goal.rotation),
                  ),
                }),
          };
    const { leftArm, rightArm, leftLeg, rightLeg } = posture.limbs;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
      ...(leftArm === undefined ? {} : { leftArm: carried(leftArm) }),
      ...(rightArm === undefined ? {} : { rightArm: carried(rightArm) }),
      ...(leftLeg === undefined ? {} : { leftLeg: carried(leftLeg) }),
      ...(rightLeg === undefined ? {} : { rightLeg: carried(rightLeg) }),
    };
    return {
      ...posture,
      root: carry.point(posture.root),
      yaw: posture.yaw + carry.yaw,
      limbs,
    };
  }

  /*
   * An action's entry as the prop it is planned on carries it: the pelvis's and
   * each foot's velocity and acceleration less the prop's own at the action's
   * start (`HumanSupportFrame.prepareAt`, the rate of the prop's origin), places and
   * joint rates unchanged. A plan made on the prop as it stood at the start and
   * then carried by its motion (`on`) reads the body's motion on the prop, not
   * in the world: a body standing still on a wagon rolling at 2 m/s enters a
   * walk on the bed at rest, not already walking at 2 m/s, or the carry would
   * add the wagon's motion a second time.
   * Parameter context: The action's context.
   * Parameter bearing: The prop identifier or the already measured bearing frame.
   * Returns: The entry relative to the prop's motion.
   */
  export function entry(
    context: Pick<IAutoMovieMotionHumanActionContext, EntryContext>,
    bearing: string | IAutoMovieMotionHumanSupportFrame.IFrame,
  ): IAutoMovieMotionHumanEntryState {
    const support: IAutoMovieMotionHumanSupportFrame.IFrame =
      typeof bearing === "string"
        ? HumanSupportFrame.prepareAt(context, {
            kind: "prop",
            subject: bearing,
          })(context.offset)
        : bearing;
    const entered: IAutoMovieMotionHumanEntryState = context.entry;
    function foot(
      standing: IAutoMovieMotionHumanEntryState.IFoot,
    ): IAutoMovieMotionHumanEntryState.IFoot {
      return {
        ...standing,
        velocity: AutoMovieEngineVector3.subtract(
          standing.velocity,
          support.velocity,
        ),
        acceleration: AutoMovieEngineVector3.subtract(
          standing.acceleration,
          support.acceleration,
        ),
      };
    }
    return {
      ...entered,
      velocity: {
        ...entered.velocity,
        linear: AutoMovieEngineVector3.subtract(
          entered.velocity.linear,
          support.velocity,
        ),
      },
      acceleration: AutoMovieEngineVector3.subtract(
        entered.acceleration,
        support.acceleration,
      ),
      feet: { left: foot(entered.feet.left), right: foot(entered.feet.right) },
    };
  }

  /*
   * A plan made on a named prop carried by that prop's motion: a walk along a
   * wagon's bed planned on the bed as it stood at the walk's start, each foot
   * planted on the prop.
   * Parameter context: The action's context.
   * Parameter plan: The plan made in the world at the start.
   * Parameter prop: The prop the body stands or walks on.
   * Parameter site: Its named bearing frame, or the whole prop frame when omitted.
   * Returns: The carried plan with its plants on the prop. The prop frame does
   * not certify a stationary window in world coordinates.
   */
  export function on(
    context: Pick<IAutoMovieMotionHumanActionContext, OnContext>,
    plan: IAutoMovieMotionHumanActionPlan,
    prop: string,
    site?: string,
  ): IAutoMovieMotionHumanActionPlan {
    const support: IAutoMovieMotionHumanContactWindow.ISupport = {
      kind: "prop",
      subject: prop,
      ...(site === undefined ? {} : { point: site }),
    };
    const reader: ReturnType<typeof context.prop> = context.prop(prop);
    const siteAt: ((t: number) => IAutoMovieRigidTransform) | undefined =
      site === undefined ? undefined : reader.prepareSite?.(site);
    const frame = (t: number): IAutoMovieRigidTransform =>
      siteAt?.(t) ?? reader.frame(t);
    const carry: (t: number) => IAutoMovieMotionHumanSupportCarry.ICarry =
      prepareOf(frame(context.offset), frame);
    const { still: _still, legsStill: _legsStill, ...moving } = plan;
    function preparePosture(
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanActionPlan.Read {
      const read: IAutoMovieMotionHumanActionPlan.Read = channels === undefined
        ? plan.posture
        : (plan.preparePosture?.(channels) ?? plan.posture);
      return (t, projection, evaluation) =>
        posture(carry(context.offset + t), read(t, projection, evaluation));
    }
    return {
      ...moving,
      contacts: plan.contacts.map(
        (
          c: IAutoMovieMotionHumanActionPlan["contacts"][number],
        ): IAutoMovieMotionHumanActionPlan["contacts"][number] =>
          c.kind === "plant" && c.support.kind === "ground"
            ? { ...c, support }
            : c,
      ),
      posture: preparePosture(),
      preparePosture,
    };
  }

  /*
   * A plan carried by the support its action is entered on
   * (`HumanSupportFrame`), claiming the channels it writes over its carrier:
   * the plan an act made in the world at its start, kept on the support.
   *
   * With an aim, the line planned at the start is re-taken on its world target
   * at every second (`HumanSupportAim`), and an aim the trunk and the arms
   * cannot keep at a frame of the act is refused here. The plan's launches (a
   * shot) are carried to their seconds with it, so a shot leaves the muzzle
   * where the displayed weapon is.
   * Parameter context: The action's context.
   * Parameter plan: The plan made at the start.
   * Parameter channels: The channels the plan claims over its carrier.
   * Parameter aim: The line kept on a world target; none when absent.
   * Returns: The carried plan. The ground branch keeps the input's stationarity
   * bounds; another support can move its world goals.
   * When keeping the aim asks the arms to present past
   * their bound (`HumanSupportAim.check`).
   */
  export function plan(
    context: Pick<IAutoMovieMotionHumanActionContext, PlanContext>,
    plan: IAutoMovieMotionHumanActionPlan,
    channels: NonNullable<IAutoMovieMotionHumanActionPlan["channels"]>,
    aim?: IAutoMovieMotionHumanSupportAim.IAim,
  ): IAutoMovieMotionHumanActionPlan {
    // On the ground there is nothing to carry: the plan is kept as made.
    if (HumanSupportFrame.entered(context).kind === "ground")
      return { ...plan, channels };
    const carryFilm: (
      t: number,
    ) => IAutoMovieMotionHumanSupportCarry.ICarry = ((
      placement: (t: number) => IAutoMovieRigidTransform,
    ): ReturnType<typeof prepareOf> =>
      prepareOf(placement(context.offset), placement))(
      HumanSupportFrame.preparePlacement(context),
    );
    const carryAt = (t: number): IAutoMovieMotionHumanSupportCarry.ICarry =>
      carryFilm(context.offset + t);
    const aimed: HumanSupportAim.IPrepared | undefined =
      aim === undefined ? undefined : HumanSupportAim.prepare(aim);
    // The root and the heading are the carrier's, which its own plan has
    // already carried; only the goals this plan made at its start ride on.
    function preparePosture(
      requested?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanActionPlan.Read {
      const read: IAutoMovieMotionHumanActionPlan.Read =
        aimed === undefined && requested !== undefined
          ? (plan.preparePosture?.(requested) ?? plan.posture)
          : plan.posture;
      return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
        const own: IAutoMovieMotionHumanPosture = read(
          t,
          projection,
          evaluation,
        );
        const carry: IAutoMovieMotionHumanSupportCarry.ICarry = carryAt(t);
        const placed: IAutoMovieMotionHumanPosture = {
          ...posture(carry, own),
          root: own.root,
          yaw: own.yaw,
        };
        return aimed === undefined ? placed : aimed.posture(carry, placed);
      };
    }
    // Admission reads only yaw and joint angles, which the carried posture
    // retains from the source. It needs no carried limb goals.
    if (aimed !== undefined)
      aimed.check(
        (t: number): IAutoMovieMotionHumanPosture => plan.posture(t),
        carryAt,
        plan.end,
      );
    const { still: _still, legsStill: _legsStill, ...moving } = plan;
    return {
      ...moving,
      channels,
      posture: preparePosture(),
      preparePosture,
      ...(plan.launches === undefined
        ? {}
        : {
            launches: plan.launches.map(prepareLaunch(context, carryFilm)),
          }),
    };
  }

  /*
   * A launch planned at the start carried to its second: its point and rotation
   * by the carry, its velocity relative to the support turned by the carry's
   * turn, the support's own velocity there (which the act already added) kept.
   * Parameter context: The action's context.
   * Parameter carry: The carry to a film second.
   * Returns: A reader of the carried launch.
   */
  function prepareLaunch(
    context: Pick<IAutoMovieMotionHumanActionContext, LaunchContext>,
    carry: (t: number) => IAutoMovieMotionHumanSupportCarry.ICarry,
  ): (l: IAutoMovieMotionPropLaunch) => IAutoMovieMotionPropLaunch {
    const supportAt: (
      t: number,
    ) => IAutoMovieMotionHumanSupportFrame.IFrame =
      HumanSupportFrame.prepareAt(context);
    return (l: IAutoMovieMotionPropLaunch): IAutoMovieMotionPropLaunch => {
      const carried: IAutoMovieMotionHumanSupportCarry.ICarry = carry(
        context.offset + l.time,
      );
      const support: IAutoMovieVector3 = supportAt(
        context.offset + l.time,
      ).velocity;
      return {
        ...l,
        point: carried.point(l.point),
        velocity: AutoMovieEngineVector3.add(
          AutoMovieEngineQuaternion.rotateVector(
            carried.turn,
            AutoMovieEngineVector3.subtract(l.velocity, support),
          ),
          support,
        ),
        ...(l.rotation === undefined
          ? {}
          : {
              rotation: AutoMovieEngineQuaternion.normalize(
                AutoMovieEngineQuaternion.multiply(carried.turn, l.rotation),
              ),
            }),
      };
    };
  }
}

/*
 * Read the turn's heading in degrees around world up.
 */
function yawOf(turn: IAutoMovieQuaternion): number {
  const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    turn,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  return (Math.atan2(ahead.x, ahead.z) * 180) / Math.PI;
}

/*
 * The alternatives of `LaunchContext`'s site.
 */
type LaunchContext = "entry" | "prop" | "performer" | "offset";

/*
 * The alternatives of `PlanContext`'s site.
 */
type PlanContext = "entry" | "prop" | "performer" | "offset";

/*
 * The alternatives of `OnContext`'s site.
 */
type OnContext = "prop" | "offset";

/*
 * The alternatives of `EntryContext`'s site.
 */
type EntryContext = "entry" | "prop" | "performer" | "offset";
