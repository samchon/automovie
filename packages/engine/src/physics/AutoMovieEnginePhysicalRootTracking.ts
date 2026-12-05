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
import type { AutoMovieEngineXpbdJoint } from "./AutoMovieEngineXpbdJoint";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import type { IAutoMovieEnginePhysicalBalanceTrace } from "./IAutoMovieEnginePhysicalBalanceTrace";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "./IAutoMovieEnginePhysicalBinding";

/** The root tracker's stance moment and input. */
export namespace AutoMovieEnginePhysicalRootTracking {
  /**
   * Prepare a body's root tracking of one bounded root demand.
   *
   * Pure functions compute the demand: the trunk servo, the momentum task and
   * integral (`AutoMovieEnginePhysicalRootDemand`), and the transitions and
   * bounds. This applies it, as the whole-body solve's root task under
   * internal actuation, otherwise as an external wrench on the root.
   *
   * @param prepared The settings, the body, its native maps and root and the
   *   integration duration.
   * @returns From the pre-integration state, the joints' references, the hip
   *   strategy's axis, and the states and diagnostic the caller keeps.
   */
  export function prepareTrack(
    prepared: IPrepareInput,
  ): (
    input: AutoMovieEnginePhysicalRootTracking.IInput,
  ) => AutoMovieEnginePhysicalRootTracking.IResult {
    const { settings, body, bound, base } = prepared;
    const external = AutoMovieEnginePhysics.preparePhysicalRootExternal({
      settings,
      body,
      dt: prepared.dt,
    });
    const at: number = bound.ids.indexOf(body.id);
    const segments: readonly AutoMovieEngineXpbdBody[] = bound.segments[at]!;
    const joints: readonly AutoMovieEngineXpbdJoint[] = bound.joints[at]!;
    const patterned: readonly IAutoMovieFootfallPattern.ILimb[] | undefined = (
      body.supportTracking?.pattern ?? body.balance?.pattern
    )?.limbs;
    const limbs: readonly IAutoMovieFootfallPattern.ILimb[] = patterned ?? [];
    const servoOf: ReturnType<
      typeof AutoMovieEnginePhysicalRootServo.prepareCompute
    > = AutoMovieEnginePhysicalRootServo.prepareCompute({
      body,
      base,
      dt: prepared.dt,
    });
    const demandOf: ReturnType<
      typeof AutoMovieEnginePhysicalRootDemand.prepareCompute
    > = AutoMovieEnginePhysicalRootDemand.prepareCompute({
      settings,
      body,
      segments,
      base,
      root: bound.bones[at]![bound.order[at]![0]!]!,
      limbs,
      dt: prepared.dt,
    });
    const swingHips: readonly ((
      torques: readonly (IAutoMovieVector3 | undefined)[],
    ) => IAutoMovieVector3)[] = limbs.map(
      (limb: IAutoMovieFootfallPattern.ILimb) =>
        prepareSwingHip(body, joints, limb),
    );
    const submit: ReturnType<typeof prepareSubmit> = prepareSubmit(
      prepared,
      limbs,
      segments,
    );
    return (
      input: AutoMovieEnginePhysicalRootTracking.IInput,
    ): AutoMovieEnginePhysicalRootTracking.IResult => {
      const { rootDynamic, rootIntent, actuation } = input;

    // The limbs a recovery swing has lifted, the swing's first.
      const swinging: readonly string[] = input.recoveryBones ?? [];
      const strength: number = input.target.strength;
      const rootGoal: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        rootIntent.pose.position,
        input.rootShift ?? { x: 0, y: 0, z: 0 },
      );
      const servo: AutoMovieEnginePhysicalRootServo.IResult =
      servoOf({
        rootDynamic,
        rootIntent,
        strength,
        internal: !!actuation,
        ...(input.seating ? { seating: input.seating } : {}),
        ...(input.planted ? { planted: input.planted } : {}),
        swinging,
      });
      if (actuation && rootDynamic) {
        const stance: number[] = patterned!.flatMap(
        (
          limb: IAutoMovieFootfallPattern.ILimb,
          place: number,
        ): number[] =>
          !swinging.includes(limb.bone) &&
          !input.target.unavailableSupports?.includes(limb.bone) &&
          (input.target.supportStrength?.[limb.bone] ?? 1) > 0
            ? [place]
            : [],
      );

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
        demandOf({
          rootIntent,
          rootGoal,
          strength,
          stance,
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
                swingHips[
                  limbs.findIndex(
                    (limb: IAutoMovieFootfallPattern.ILimb): boolean =>
                      limb.bone === bone,
                  )
                ]?.(actuation) ?? { x: 0, y: 0, z: 0 },
            ),
          }),
          orientation: servo.orientation,
          intended: servo.intended,
          goals: input.goals,
          t: input.t,
        });
        const supportWrench: SupportWrench | undefined = submit(
          input,
          stance,
          demand.wrench,
        );
        return {
        ...(demand.release ? { release: demand.release } : {}),
        ...(input.integral && demand.integral
          ? { integral: demand.integral }
          : {}),
        ...(input.icp && demand.icp ? { icp: { ...demand.icp, key } } : {}),
        ...(supportWrench ? { supportWrench } : {}),
        ...(demand.trace ? { trace: demand.trace } : {}),
      };
      }
      if (rootDynamic && !actuation) {
        const wrench: ITrackWrench = external({
          base,
          rootGoal,
          rootIntent,
          strength,
          orientation: servo.orientation,
          gravity: input.gravity,
        });
        base.addForce(wrench.force);
        base.addTorque(wrench.torque);
      }
      return {};
    };
  }

  /**
   * The moment the stance supports bear about the body, world N m.
   *
   * The trunk servo's moment plus each swinging hip's torque, since the
   * stance hips take `τ_stance = -τ_torso - τ_swing` (Yin et al. 2007, 3.2;
   * Pratt et al., M2V2, VII-D2, VII-E4). A swing hip's demand is never
   * trimmed to make room for the trunk.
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
     * The unit world axis the hip strategy turns the trunk about this step.
     *
     * The stance hips release it; absent without a hip strategy.
     */
    release?: IAutoMovieVector3;

    /** The centre-of-pressure integral after this step, while one is kept. */
    integral?: AutoMovieEnginePhysicalStanceBalance.IIntegral;

    /** The capture-point controller's state and walking state, if it ran. */
    icp?: IIcpState;

    /** The task's feasible split over the support, at the cache's instants. */
    supportWrench?: IAutoMovieEnginePhysicalBinding["supportWrenches"][number];

    /** The stance's demand as traced, while a stance is planted. */
    trace?: IAutoMovieEnginePhysicalBalanceTrace;
  }

  /** What every step of a body's root tracking shares. */
  export interface IPrepareInput {
    /** Admitted global physical settings. */
    settings: Pick<
      IAutoMoviePhysicalSimulationInput.IInput,
      "gravity" | "floor" | "rate" | "substeps"
    >;
    /** Admitted provider and controller. */
    body: IAutoMoviePhysicalSimulationInput.IBody;
    /** Transient native maps. */
    bound: Pick<
      IAutoMovieEnginePhysicalBinding,
      "ids" | "bones" | "segments" | "joints" | "order"
    >;
    /** Native root wrapper. */
    base: AutoMovieEngineXpbdBody;
    /** Native integration duration. */
    dt: number;
  }

  /** The same pre-integration state used by endpoint and joint controllers. */
  export interface IInput {
    /** Whether the root is currently dynamically owned. */
    rootDynamic: boolean;
    /** Independent root motor intent captured before actual-root fitting. */
    rootIntent: IAutoMovieSamplePhysicalTarget.IResult;
    /** Effective effort after physical balance assessment. */
    target: IAutoMoviePhysicalSimulationInput.ITarget;
    /** Recovery's bounded virtual root-position intent. */
    rootShift?: IAutoMovieVector3;
    /** The stance carriers' planted poses: authored, moved by a landed step. */
    planted?: Readonly<
      Record<string, IAutoMovieRigidTransform>
    >;
    /** Each stance foot's seating and ramped bearing and flatness shares. */
    seating?: Readonly<Record<string, IInputSeatingEntry>>;
    /**
     * The authored centre of mass moved with any landed step, world metres.
     *
     * Internal actuation balances it.
     */
    center?: IAutoMovieVector3;
    /** Whether a recovery step has landed on a new support polygon. */
    landed?: boolean;
    /** The centre-of-pressure integral's persisted state. */
    integral?: AutoMovieEnginePhysicalStanceBalance.IIntegral;
    /** The capture-point controller's state and its last walking state. */
    icp?: IIcpState;
    /** The plan's pendulum rate this substep, per second, if it set one. */
    omega?: number;
    /**
     * The planned capture point and rate this substep, world X and Z.
     *
     * Absent, the authored centre of mass's at rest.
     */
    desired?: IInputDesired;
    /** Whether an external push lands on the body this control frame. */
    pushed?: boolean;
    /** Declared gravity-compensation moment about the root. */
    gravity: IAutoMovieVector3;
    /** Internal Cartesian moments accumulate into bounded joint motors. */
    actuation?: (
      | IAutoMovieVector3
      | undefined
    )[];
    /** Solved floor witnesses with their impulses and centres of pressure. */
    supports: IAutoMovieCollectPhysicalSupports.ISupport[];
    /** Endpoints recovery owns: lifted swing limbs, both of a diagonal pair. */
    recoveryBones?: readonly string[];
    /** Limbs asked to step but not lifted yet, their shares ramping out. */
    requested?: readonly string[];
    /** Enclosing cache interval. */
    step: number;
    /** Exact declared native tick time, seconds. */
    t: number;

    /** The momentum task's reference: segment goals with the root offset. */
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>;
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
    /** When the present seating or its pending change began, local seconds. */
    start: number;
    /** The bearing share in [0, 1], ramping toward grounded. */
    bearing?: number;
    /** The flatness share in [0, 1], ramping toward grounded and seated. */
    flat?: number;
    /** The low-passed floor load, newtons, deciding lift-off and touchdown. */
    load?: number;
    /** The entry share in [0, 1]: zero while unloaded, ramping in on touch. */
    entry?: number;
    /** The sole's own height spread latched when its stance began, metres. */
    relief?: number;
    /** The foot's world support point and rotation, latched at touchdown. */
    anchor?: IInputSeatingEntryAnchor;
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
    /** The foot's support point, world metres, latched at touchdown. */
    point: IAutoMovieVector3;
    /** The foot's rotation latched with `point`, world frame. */
    rotation: IAutoMovieQuaternion;
  }

  interface ITrackWrench {
    force: IAutoMovieVector3;
    torque: IAutoMovieVector3;
  }
}

/**
 * Prepare the torque a swinging hip exerts on its thigh, in world N m.
 *
 * Read from the swing drive's demand already accumulated at that hip
 * (`advancePhysicalBalance`). Its reaction turns the torso, so the stance
 * supports add it to the torso's moment (Yin, Loken and van de Panne 2007,
 * Section 3.2).
 */
function prepareSwingHip(
  body: IAutoMoviePhysicalSimulationInput.IBody,
  joints: readonly AutoMovieEngineXpbdJoint[],
  limb: IAutoMovieFootfallPattern.ILimb,
): (
  torques: readonly (IAutoMovieVector3 | undefined)[],
) => IAutoMovieVector3 {
  const index: number = body.profile.joints.findIndex(
    (candidate: IAutoMoviePhysicalJoint): boolean =>
      candidate.child === limb.chain[0],
  );
  const native: AutoMovieEngineXpbdJoint | undefined = joints[index];
  return (
    torques: readonly (IAutoMovieVector3 | undefined)[],
  ): IAutoMovieVector3 => {
    const local: IAutoMovieVector3 | undefined = torques[index];
    if (!native || !local) return { x: 0, y: 0, z: 0 };
    const frame: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      native.parent.rotation(),
      native.joint.parentFrame.rotation,
    );
    return AutoMovieEngineQuaternion.rotateVector(frame, local);
  };
}

/** One diagnostic of what the supports were asked. */
type SupportWrench =
  IAutoMovieEnginePhysicalBinding["supportWrenches"][number];

/**
 * Prepare a body's momentum task for the motors' whole-body solve.
 *
 * Set while a stance limb presses the floor, with its support transitions
 * (`physicalRootTransitions`). At the cache's instants it returns the task's
 * feasible split over the measured support points, as a diagnostic.
 */
function prepareSubmit(
  prepared: AutoMovieEnginePhysicalRootTracking.IPrepareInput,
  limbs: readonly IAutoMovieFootfallPattern.ILimb[],
  segments: readonly AutoMovieEngineXpbdBody[],
): (
  input: AutoMovieEnginePhysicalRootTracking.IInput,
  stance: readonly number[],
  wrench: AutoMovieEngineXpbdWorld.IRootTask,
) => SupportWrench | undefined {
  const { settings, body } = prepared;
  const transitions = AutoMovieEnginePhysics.preparePhysicalRootTransitions({
    pattern: limbs,
    profile: body.profile,
    segments,
  });
  return (
    input: AutoMovieEnginePhysicalRootTracking.IInput,
    places: readonly number[],
    wrench: AutoMovieEngineXpbdWorld.IRootTask,
  ): SupportWrench | undefined => {
    const { step, t } = input;
    const stance: readonly IAutoMovieFootfallPattern.ILimb[] = places.map(
      (place: number): IAutoMovieFootfallPattern.ILimb => limbs[place]!,
    );
    const task: AutoMovieEngineXpbdWorld.IRootTask = {
    ...wrench,
    ...transitions({
      stance,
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
      stance.some(
        (limb: IAutoMovieFootfallPattern.ILimb): boolean =>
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
    if (points.length > 0) prepared.base.rootTask = task;
    if (
    Math.round(t * settings.rate * settings.substeps!) %
      settings.substeps! !==
    0
  )
    return undefined;
    const allocated: IAutoMovieDistributePhysicalSupportWrench.IResult =
    AutoMovieEnginePhysics.distributePhysicalSupportWrench({
      origin: task.origin,
      force: task.force,
      torque: task.torque,
      maximumForce: body.maximumRootForce * input.target.strength,
      points,
    });
    return {
      body: body.id,
      time: step / settings.rate,
      origin: task.origin,
      requested: { force: task.force, torque: task.torque },
      allocated: { force: allocated.force, torque: allocated.torque },
      residual: allocated.residual,
      pointCount: allocated.forces.length,
    };
  };
}
