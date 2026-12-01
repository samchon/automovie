import type {
  IAutoMovieCollectPhysicalSupports,
  IAutoMovieDistributePhysicalSupportWrench,
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalIcpController } from "./AutoMovieEnginePhysicalIcpController";
import { AutoMovieEnginePhysicalRootDemand } from "./AutoMovieEnginePhysicalRootDemand";
import { AutoMovieEnginePhysicalRootServo } from "./AutoMovieEnginePhysicalRootServo";
import type { AutoMovieEnginePhysicalStanceBalance } from "./AutoMovieEnginePhysicalStanceBalance";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import type { IAutoMovieEnginePhysicalBalanceTrace } from "./IAutoMovieEnginePhysicalBalanceTrace";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "./IAutoMovieEnginePhysicalBinding";

/** The root tracker's stance moment and input. */
export namespace AutoMovieEnginePhysicalRootTracking {
  /**
   * Realize one bounded root demand through an external wrench, or under
   * internal actuation as the root task of the motors' whole-body solve.
   *
   * The demand is computed by pure functions: the trunk's servo
   * (`AutoMovieEnginePhysicalRootServo`), the stance's or the mass centre's
   * momentum task and the centre-of-pressure integral after it
   * (`AutoMovieEnginePhysicalRootDemand`), and the task's support transitions
   * and force bounds (`physicalRootTransitions`, `physicalRootBounds`). This
   * function applies them: it sets the task on the world, writes the integral
   * back into the caller's state, records the task's feasible split as a
   * diagnostic at the cache's instants, or applies the external wrench to the
   * root.
   *
   * @param input The pre-integration state the endpoint and joint controllers
   *   use.
   * @returns What the root's tracking leaves the joints' references: the hip
   *   strategy's axis while it turns the trunk.
   */
  export function track(
    input: AutoMovieEnginePhysicalRootTracking.IInput,
  ): AutoMovieEnginePhysicalRootTracking.IResult {
    const { body, bound, base, rootDynamic, rootIntent, actuation } = input;

    // The limbs a recovery swing has lifted, the swing's first.
    const swinging: readonly string[] = input.recoveryBones ?? [];
    const strength: number = input.target.strength;
    const rootGoal: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      rootIntent.pose.position,
      input.rootShift ?? { x: 0, y: 0, z: 0 },
    );
    const servo: AutoMovieEnginePhysicalRootServo.IResult =
      AutoMovieEnginePhysicalRootServo.compute({
        body,
        base,
        rootDynamic,
        rootIntent,
        strength,
        internal: !!actuation,
        ...(input.seating ? { seating: input.seating } : {}),
        ...(input.planted ? { planted: input.planted } : {}),
        swinging,
        dt: input.dt,
      });
    if (actuation && rootDynamic) {
      const limbs: IAutoMovieFootfallPattern["limbs"][number][] = (
        body.supportTracking?.pattern ?? body.balance!.pattern
      ).limbs.filter(
        (limb: IAutoMovieFootfallPattern["limbs"][number]): boolean =>
          !swinging.includes(limb.bone) &&
          !input.target.unavailableSupports?.includes(limb.bone) &&
          (input.target.supportStrength?.[limb.bone] ?? 1) > 0,
      );
      const at: number = bound.ids.indexOf(body.id);
      const segments: readonly IAutoMovieEntry<
        string,
        AutoMovieEngineXpbdBody
      >[] = bound.segments[at]!;

      // The capture-point controller is initialized whenever its walking state
      // changes, as IHMC initializes it on every new ICP plan
      // (`LinearMomentumRateControlModule.updateICPControllerState` l.530-538,
      // `ICPController.initialize` l.232-236): here, when the swinging limbs
      // change.
      const key: string = swinging.join("+");
      const icp: AutoMovieEnginePhysicalIcpController.IState | undefined =
        input.icp
          ? input.icp.key === key
            ? input.icp
            : AutoMovieEnginePhysicalIcpController.initialize(input.icp)
          : undefined;
      const demand: AutoMovieEnginePhysicalRootDemand.IResult =
        AutoMovieEnginePhysicalRootDemand.compute({
          settings: input.settings,
          body,
          segments,
          base,
          root: bound.order[at]![0]!.bone,
          rootIntent,
          rootGoal,
          strength,
          stance: limbs,
          ...(input.seating ? { seating: input.seating } : {}),
          ...(input.planted ? { planted: input.planted } : {}),
          ...(input.center ? { center: input.center } : {}),
          ...(input.landed !== undefined ? { landed: input.landed } : {}),
          ...(input.integral ? { integral: input.integral } : {}),
          ...(icp
            ? {
                icp: {
                  state: icp,
                  ...(input.desired ? { desired: input.desired } : {}),
                },
              }
            : {}),
          ...(input.omega !== undefined ? { omega: input.omega } : {}),
          ...(input.pushed !== undefined ? { pushed: input.pushed } : {}),
          supports: input.supports,
          swinging,
          moment: AutoMovieEnginePhysicalRootTracking.moment({
            trunk: servo.orientation,
            swings: swinging.map(
              (bone: string): IAutoMovieVector3 =>
                swingHip(body, segments, bone, actuation),
            ),
          }),
          orientation: servo.orientation,
          intended: servo.intended,
          goals: input.goals,
          seconds: input.seconds,
          dt: input.dt,
          ...(input.trace ? { trace: input.trace } : {}),
        });

      // The integral and the controller are the caller's state, advanced in
      // place.
      if (input.integral && demand.integral)
        Object.assign(input.integral, demand.integral);
      if (input.icp && demand.icp)
        Object.assign(input.icp, demand.icp, { key });
      submit(input, limbs, demand.wrench);
      return demand.release ? { release: demand.release } : {};
    }
    if (rootDynamic && !actuation) {
      const wrench: ITrackWrench = AutoMovieEnginePhysics.physicalRootExternal({
        settings: input.settings,
        body,
        base,
        rootGoal,
        rootIntent,
        strength,
        orientation: servo.orientation,
        gravity: input.gravity,
        dt: input.dt,
      });
      base.addForce(wrench.force);
      base.addTorque(wrench.torque);
    }
    return {};
  }

  /**
   * The moment the stance's supports are asked to bear about the body, world N
   * m: the trunk's orientation servo in every support, single as double, and
   * each swinging hip's torque on its thigh, whose reaction the stance holds.
   * The stance hips hold the trunk in the world frame and take the swing's
   * reaction, tau_stance = -tau_torso - tau_swing (Yin, Loken and van de Panne
   * 2007, Section 3.2; Pratt et al., M2V2, Sections VII-D2 and VII-E4); the
   * centre of pressure's room bounds what is borne
   * (`AutoMovieEnginePhysicalStanceAllocation.allocate`). A swing hip's own
   * demand is carried whole and never trimmed to make room for the trunk: the
   * swing keeps its own task.
   *
   * @param input The trunk's servo moment and each swinging hip's torque on its
   *   thigh, world N m.
   * @returns Their sum, world N m.
   */
  export function moment(input: IMomentInput): IAutoMovieVector3 {
    return input.swings.reduce(
      (sum: IAutoMovieVector3, hip: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(sum, hip),
      input.trunk,
    );
  }

  /** What the root's tracking leaves the joints' references. */
  export interface IResult {
    /**
     * The world axis, unit length, the stance's hip strategy turns the trunk
     * about this step, which the stance hips release
     * (`AutoMovieEnginePhysicalStanceDemand.demand`); absent without it.
     */
    release?: IAutoMovieVector3;
  }

  /** The same pre-integration state used by endpoint and joint controllers. */
  export interface IInput {
    /** Admitted global physical settings. */ settings: Pick<
      IAutoMoviePhysicalSimulationInput.IInput,
      "gravity" | "floor" | "rate" | "substeps"
    >;
    /** Admitted provider and controller. */ body: IAutoMoviePhysicalSimulationInput.IBody;
    /** Transient native maps and prediction destination. */ bound: Pick<
      IAutoMovieEnginePhysicalBinding,
      "segments" | "order" | "supportWrenches"
    >;
    /** Native root wrapper. */ base: AutoMovieEngineXpbdBody;
    /** Whether the root is currently dynamically owned. */ rootDynamic: boolean;
    /** Independent root motor intent captured before actual-root fitting. */ rootIntent: IAutoMovieSamplePhysicalTarget.IResult;
    /** Effective effort after physical balance assessment. */ target: IAutoMoviePhysicalSimulationInput.ITarget;
    /** Recovery's bounded virtual root-position intent. */ rootShift?: IAutoMovieVector3;
    /** The stance carriers' planted poses: authored, moved by a landed step. */ planted?: Readonly<
      Record<string, IAutoMovieRigidTransform>
    >;
    /**
     * Each stance foot's seating and its ramped bearing and flatness shares
     * (`advancePhysicalBalance`).
     */ seating?: Readonly<Record<string, IInputSeatingEntry>>;
    /**
     * The authored pose's centre of mass, world metres, moved with any landed
     * step; internal actuation balances it.
     */ center?: IAutoMovieVector3;
    /**
     * Whether a recovery step has landed, so the stance stands on a new
     * polygon.
     */ landed?: boolean;
    /**
     * The centre-of-pressure integral's persisted state, advanced in place
     * (`AutoMovieEnginePhysicalRootDemand.integrate`).
     */ integral?: AutoMovieEnginePhysicalStanceBalance.IIntegral;
    /**
     * The capture-point feedback controller's persisted state and the walking
     * state it last ran in, advanced in place
     * (`AutoMovieEnginePhysicalBipedPressure`).
     */ icp?: IIcpState;
    /**
     * The pendulum's rate the plan ran at this substep, per second
     * (`IAutoMoviePhysicalRecoveryState.omega`), if it set one.
     */ omega?: number;
    /**
     * The planned capture point and its rate this substep, world x and z
     * (`physicalBalancePlan`); absent for the authored centre of mass's at
     * rest.
     */ desired?: IInputDesired;
    /** Whether an external push lands on the body this control frame. */ pushed?: boolean;
    /** Declared gravity-compensation moment about the root. */ gravity: IAutoMovieVector3;
    /** Internal Cartesian moments accumulate into bounded joint motors. */ actuation?: IAutoMovieEntry<
      string,
      IAutoMovieVector3
    >[];
    /**
     * Actual solved floor witnesses with their measured impulses and centres of
     * pressure.
     */ supports: IAutoMovieCollectPhysicalSupports.ISupport[];
    /**
     * Endpoints currently owned by recovery: the lifted swing limbs, a diagonal
     * pair's both.
     */ recoveryBones?: readonly string[];
    /**
     * Limbs asked to step that have not lifted yet: each one's share of the
     * stance ramps out.
     */ requested?: readonly string[];
    /** Enclosing cache interval. */ step: number;
    /** Exact declared native tick time. */ seconds: number;
    /** Native integration duration. */ dt: number;
    /** The world whose motors' solve takes the root's task. */ world: Pick<
      AutoMovieEngineXpbdWorld,
      "rootTasks"
    >;
    /**
     * Every segment's sampled goal, with the balance's root offset; the
     * momentum task's reference pose.
     */ goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>;
    /** Where the stance's demand is recorded, if anywhere. */ trace?: IAutoMovieEnginePhysicalBalanceTrace[];
  }

  /** The capture-point controller's state and the walking state it ran in. */
  export interface IIcpState
    extends AutoMovieEnginePhysicalIcpController.IState {
    /** The walking state's key the controller last ran in. */
    key: string;
  }

  /** The desired object of {@link IInput}. */
  export interface IInputDesired {
    /** The planned capture point this substep, world x and z, metres. */
    position: IInputDesiredPosition;
    /** The planned capture point's rate, world x and z, metres per second. */
    velocity: IInputDesiredVelocity;
  }

  /** The planned capture point's rate, world x and z, metres per second. */
  export interface IInputDesiredVelocity {
    /** The world x velocity, metres per second. */
    x: number;
    /** The world z velocity, metres per second. */
    z: number;
  }

  /** The planned capture point, world x and z, metres. */
  export interface IInputDesiredPosition {
    /** The world x coordinate, metres. */
    x: number;
    /** The world z coordinate, metres. */
    z: number;
  }

  /** The `seating` of `IInput`. */
  export interface IInputSeatingEntry {
    /** Whether the foot's sole is flat on its plant. */
    seated: boolean;
    /**
     * The second the present seating, or the pending change to it, began, local
     * seconds.
     */
    since: number;
    /** The bearing share in [0, 1], ramping toward whether the foot is grounded. */
    bearing?: number;
    /**
     * The flatness share in [0, 1], ramping toward whether the foot is grounded
     * and seated.
     */
    flat?: number;
    /**
     * The low-passed measured floor load, newtons, which decides lift-off and
     * touchdown only.
     */
    load?: number;
    /**
     * The entry share in [0, 1]: zero while the foot is out of contact and
     * unloaded, ramping in once it touches again.
     */
    entry?: number;
    /** The sole's own height spread latched when its stance began, metres. */
    relief?: number;
    /**
     * The foot's actual support point and rotation, latched when its stance
     * began or when it last touched again, world frame.
     */
    anchor?: IInputSeatingEntryAnchor;
  }

  interface ITrackWrench {
    force: IAutoMovieVector3;
    torque: IAutoMovieVector3;
  }

  /** The `input` argument of `moment`. */
  export interface IMomentInput {
    /** The trunk's orientation servo moment, world N m. */
    trunk: IAutoMovieVector3;
    /** Each swinging hip's torque on its thigh, world N m. */
    swings: readonly IAutoMovieVector3[];
  }

  /** The `anchor` of `seating` of `IInput`. */
  export interface IInputSeatingEntryAnchor {
    /**
     * The foot's actual support point, world metres, latched when its stance
     * began or when it last touched again.
     */
    point: IAutoMovieVector3;
    /** The foot's rotation latched with `point`, world frame. */
    rotation: IAutoMovieQuaternion;
  }
}

/*
 * The torque the swinging hip exerts on its thigh, world N m: the swing drive's
 * demand already accumulated at that hip (`advancePhysicalBalance`). Its
 * reaction turns the torso, so the stance supports add it to the torso's moment
 * (Yin, Loken and van de Panne 2007, Section 3.2). None while no limb swings.
 */
function swingHip(
  body: IAutoMoviePhysicalSimulationInput.IBody,
  segments: readonly IAutoMovieEntry<string, AutoMovieEngineXpbdBody>[],
  swing: string | undefined,
  torques: readonly IAutoMovieEntry<string, IAutoMovieVector3>[],
): IAutoMovieVector3 {
  const limb: IAutoMovieFootfallPattern["limbs"][number] | undefined = (
    body.supportTracking?.pattern ?? body.balance?.pattern
  )?.limbs.find(
    (candidate: IAutoMovieFootfallPattern["limbs"][number]): boolean =>
      candidate.bone === swing,
  );
  const joint: IAutoMoviePhysicalJoint | undefined = limb
    ? body.profile.joints.find(
        (candidate: IAutoMoviePhysicalJoint): boolean =>
          candidate.child === limb.chain[0],
      )
    : undefined;
  const local: IAutoMovieVector3 | undefined = joint
    ? torques.find((entry) => entry.key === joint.id)?.value
    : undefined;
  if (!joint || !local) return { x: 0, y: 0, z: 0 };
  const frame: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    segments.find((entry) => entry.key === joint.parent)!.value.rotation(),
    joint.parentFrame.rotation,
  );
  return AutoMovieEngineQuaternion.rotateVector(frame, local);
}

/*
 * Set a body's momentum task for the motors' whole-body solve while a stance
 * limb presses the floor, with its support transitions
 * (`physicalRootTransitions`), and keep in the cache, at its instants, the
 * task's feasible split over the measured support points, a diagnostic of what
 * the supports were asked.
 */
function submit(
  input: AutoMovieEnginePhysicalRootTracking.IInput,
  limbs: readonly IAutoMovieFootfallPattern["limbs"][number][],
  wrench: AutoMovieEngineXpbdWorld.IRootTask,
): void {
  const { settings, body, bound, step, seconds } = input;
  const task: AutoMovieEngineXpbdWorld.IRootTask = {
    ...wrench,
    ...AutoMovieEnginePhysics.physicalRootTransitions({
      pattern: (
        body.supportTracking?.pattern ??
        body.balance?.pattern ?? { limbs: [] }
      ).limbs,
      segments: bound.segments[bound.ids.indexOf(body.id)]!,
      stance: limbs,
      requested: input.requested ?? [],
      lifted: input.recoveryBones ?? [],
      ...(input.seating ? { seating: input.seating } : {}),
      force: Math.max(0, wrench.force.y),
    }),
  };
  const points: (IAutoMovieCollectPhysicalSupports.IPoint & {
    bone: string;
  })[] = input.supports
    .filter((support: IAutoMovieCollectPhysicalSupports.ISupport): boolean =>
      limbs.some(
        (limb: IAutoMovieFootfallPattern["limbs"][number]): boolean =>
          limb.bone === support.bone,
      ),
    )
    .flatMap(
      (
        support: IAutoMovieCollectPhysicalSupports.ISupport,
      ): (IAutoMovieCollectPhysicalSupports.IPoint & { bone: string })[] =>
        support.samples.map(
          (
            sample: IAutoMovieCollectPhysicalSupports.IPoint,
          ): IAutoMovieCollectPhysicalSupports.IPoint & { bone: string } => ({
            bone: support.bone,
            ...sample,
          }),
        ),
    );
  if (points.length > 0) {
    const at: number = input.world.rootTasks.findIndex(
      (entry) => entry.key === input.base,
    );
    input.world.rootTasks.splice(
      at < 0 ? input.world.rootTasks.length : at,
      1,
      { key: input.base, value: task },
    );
  }
  if (
    Math.round(seconds * settings.rate * settings.substeps!) %
      settings.substeps! !==
    0
  )
    return;
  const allocated: IAutoMovieDistributePhysicalSupportWrench.IResult =
    AutoMovieEnginePhysics.distributePhysicalSupportWrench({
      origin: task.origin,
      force: task.force,
      torque: task.torque,
      maximumForce: body.maximumRootForce * input.target.strength,
      points,
    });
  bound.supportWrenches.push({
    body: body.id,
    seconds: step / settings.rate,
    origin: task.origin,
    requested: { force: task.force, torque: task.torque },
    allocated: { force: allocated.force, torque: allocated.torque },
    residual: allocated.residual,
    pointCount: allocated.forces.length,
  });
}
