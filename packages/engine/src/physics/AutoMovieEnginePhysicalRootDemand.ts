import type {
  IAutoMovieCollectPhysicalSupports,
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalBalance } from "./AutoMovieEnginePhysicalBalance";
import type { AutoMovieEnginePhysicalIcpController } from "./AutoMovieEnginePhysicalIcpController";
import { AutoMovieEnginePhysicalRotationVector } from "./AutoMovieEnginePhysicalRotationVector";
import { AutoMovieEnginePhysicalStanceBalance } from "./AutoMovieEnginePhysicalStanceBalance";
import { AutoMovieEnginePhysicalStanceDemand } from "./AutoMovieEnginePhysicalStanceDemand";
import { AutoMovieEnginePhysicalStanceSwing } from "./AutoMovieEnginePhysicalStanceSwing";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import type { IAutoMovieEnginePhysicalBalanceTrace } from "./IAutoMovieEnginePhysicalBalanceTrace";
import { physicalSegmentIndex } from "../internal/physical-geometry/physicalSegmentIndex";
import { preparePhysicalSupportFootprint } from "../internal/physical-balance/preparePhysicalSupportFootprint";
import { readNativePhysicalSupportPose } from "../internal/physical-balance/readNativePhysicalSupportPose";

/** The demands {@link physicalRootDemand} computes. */
export namespace AutoMovieEnginePhysicalRootDemand {
  /**
   * Prepare the root's demand under internal actuation (`trackPhysicalRoot`):
   * the momentum task the supports are asked to realize in the motors'
   * whole-body solve, and the centre-of-pressure integral after it.
   *
   * Internal actuation balances by the centre of pressure, not by holding the
   * pelvis (`AutoMovieEnginePhysicalStanceBalance`). While a stance is planted
   * the supports carry the pendulum's force and the moment asked of them, the
   * trunk's servo and any swinging hip's reaction (Yin, Loken and van de Panne
   * 2007, Section 3.2), within the centre of pressure's room
   * (`AutoMovieEnginePhysicalStanceDemand.prepareDemand`), each stance foot by its
   * bearing and flatness shares. A foot that is not flat bears toward its
   * ankle joint centre or its declared support point on a jointless carrier.
   * An unseated foot bears on its current edge (Coros, Beaudoin and van de
   * Panne 2010, Section 3.3). The trunk is held in the
   * world frame as motion, its angular velocity after the step turning it
   * toward the intended attitude at its servo's rate, stiffness over damping,
   * on an error saturated as Feng et al. 2013 saturate theirs (Section III-B),
   * but along the hip strategy's axis while the strategy turns it, where its
   * spin is left as it is. Otherwise the task is the
   * mass centre's servo (`physicalCentroidalTask`). The integral reads the
   * realized centre of pressure from the actual contact points weighted by
   * their normal impulses (Stephens 2011, Eq. 5.31), frozen while the command
   * is clamped, a push lands, a limb swings or a foot is not fully in, and
   * reset when the swinging limbs change. A balancing body's centre of pressure
   * and pivot are IHMC's capture-point controller's
   * (`AutoMovieEnginePhysicalBipedPressure`) on its planted contacts, whatever
   * their number, which keeps no integral.
   *
   * @param prepared The simulation's settings, the simulated body, its segments
   *   and root body, the root's bone, the limbs a stance is named from and the
   *   integration duration.
   * @returns From the root's intent, goal and tracking strength, the stance
   *   limbs and their seating, the planted poses and authored centre of mass,
   *   whether a step has landed, the integral, whether a push lands, the
   *   measured supports, the lifted limbs, the moment asked of the stance, the
   *   trunk servo's moment and intended attitude and the segments' goals: the
   *   task's wrench; while a stance is planted and an integral is kept, the
   *   integral after this step, the step's trace; and the hip strategy's axis
   *   while it runs. The input is never written.
   */
  export function prepareCompute(
    prepared: IPrepareInput,
  ): (input: IInput) => AutoMovieEnginePhysicalRootDemand.IResult {
    const { settings, body, segments, base, limbs } = prepared;
    const nativeSupport = readNativePhysicalSupportPose(
      body.profile,
      segments,
    );
    const edge = limbs.map((limb) =>
      preparePhysicalSupportFootprint(body.profile, limb, settings.floor),
    );
    const pivots: readonly (() => IAutoMovieVector3)[] = limbs.map(
      (limb: IAutoMovieFootfallPattern.ILimb): (() => IAutoMovieVector3) => {
        const joint: IAutoMoviePhysicalJoint | undefined =
          body.profile.joints.find(
            (candidate: IAutoMoviePhysicalJoint): boolean =>
              candidate.child === limb.bone,
          );
        const rigid: AutoMovieEngineXpbdBody =
          segments[physicalSegmentIndex(body.profile, joint?.parent ?? limb.bone)]!;
        const point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3 =
          AutoMovieEnginePhysics.preparePhysicalSupportPoint(
            joint?.parentFrame.position ?? limb.localPoint,
          );
        return (): IAutoMovieVector3 =>
          point({ position: rigid.translation(), rotation: rigid.rotation() });
      },
    );

    // Each limb's contact bodies: its endpoint's and its contacts'.
    const bodies: readonly AutoMovieEngineXpbdBody[][] = limbs.map(
      (limb: IAutoMovieFootfallPattern.ILimb): AutoMovieEngineXpbdBody[] =>
        [limb.bone, ...(limb.contacts ?? [])].flatMap(
          (name: string): AutoMovieEngineXpbdBody[] => {
            const rigid: AutoMovieEngineXpbdBody | undefined =
              segments[physicalSegmentIndex(body.profile, name)];
            return rigid ? [rigid] : [];
          },
        ),
    );
    const shares: readonly number[] = body.profile.segments.map(
      (segment: IAutoMoviePhysicalSegment): number =>
        segment.mass / body.profile.mass,
    );
    const momentum: ReturnType<
      typeof AutoMovieEnginePhysicalStanceSwing.prepareMomentum
    > = AutoMovieEnginePhysicalStanceSwing.prepareMomentum(body.profile);
    const g: number = Math.abs(settings.gravity.y);
    const gravityScale: number =
      body.mode.kind === "exaggerated" ? body.mode.gravity : 1;
    const demand: ReturnType<
      typeof AutoMovieEnginePhysicalStanceDemand.prepareDemand
    > = AutoMovieEnginePhysicalStanceDemand.prepareDemand({
      settings,
      body,
      limbs,
      dt: prepared.dt,
    });
    const centroidalTask: ReturnType<
      typeof AutoMovieEnginePhysicalBalance.prepareCentroidalTask
    > = AutoMovieEnginePhysicalBalance.prepareCentroidalTask({
      profile: body.profile,
      segments,
      root: prepared.root,
      dt: prepared.dt,
    });
    const integrate: ReturnType<typeof prepareIntegrate> = prepareIntegrate(
      prepared.dt,
    );
    const turn: number =
      body.rootTorque && body.rootTorque.damping > 0
        ? body.rootTorque.stiffness / body.rootTorque.damping
        : 0;
    return (input: IInput): AutoMovieEnginePhysicalRootDemand.IResult => {
      const { rootIntent, seating, integral } = input;
      const origin: IAutoMovieVector3 = base.worldCom();
      const feet: readonly AutoMovieEnginePhysicalStanceDemand.IInputFoot[] =
      input.stance.map(
        (place: number): AutoMovieEnginePhysicalStanceDemand.IInputFoot => {
          const limb: IAutoMovieFootfallPattern.ILimb = limbs[place]!;
          const seat: IInputSeatingEntry | undefined = seating?.[limb.bone];
          const flat: number = seat?.flat ?? 1;
          const load: number | undefined = seat?.load;
          return {
            limb: place,
            bearing: seat?.bearing ?? 1,
            flat,
            ankle: pivots[place]!(),
            ...(load !== undefined ? { load } : {}),
            ...(flat > 0
              ? {}
              : {
                  edge: edge[place]!(nativeSupport),
                }),
          };
        },
      );

    // The body's centroidal angular momentum, and the capture point's shift
    // for it (`AutoMovieEnginePhysicalStanceSwing.prepareMomentum`, `spin`).
      let whole: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const [index, share] of shares.entries())
      whole = AutoMovieEngineVector3.add(
        whole,
        AutoMovieEngineVector3.scale(segments[index]!.worldCom(), share),
      );
      const spun: IAutoMovieVector3 = momentum(segments, whole);
      const shift: IAutoMovieVector3 = AutoMovieEnginePhysicalStanceSwing.spin(
        spun,
        Math.sqrt(g / Math.max(1e-6, whole.y - settings.floor)),
        body.profile.mass,
        g,
      );
      const stance: AutoMovieEnginePhysicalStanceDemand.IResult | undefined =
      input.planted && input.center
        ? demand({
            segments,
            stance: feet,
            planted: input.planted,
            center: input.center,
            ...(input.landed ? { landed: input.landed } : {}),
            spin: shift,
            velocity: rootIntent.velocity,
            // Each swinging hip's reaction and the trunk's orientation servo,
            // in single support as in double, served after capture with the
            // centre of pressure kept on the support
            // (`AutoMovieEnginePhysicalStanceAllocation.prepareAllocate`; `trackPhysicalRoot.moment`).
            // With its feet held, a body has few joint motions beyond what its
            // momentum fixes, a four-support body none, so the trunk turns back
            // through the ground's moment, which the stance leg realizes while
            // the swing keeps its own task; the stance hips and the root's spin
            // row hold it where the legs leave freedom
            // (`AutoMovieEnginePhysicalStanceJointTarget`). Its heading is the ground's in any
            // support: no joint motion turns the whole body about the vertical,
            // so its yaw servo is the feet's torsional friction (`AutoMovieEngineXpbdSupportRows`).
            torque: input.moment,
            origin,
            // The trunk's intended attitude, which its hip strategy's angle is
            // measured from (`AutoMovieEnginePhysicalStanceHip.prepareHip`): the strategy that
            // holds the body instead of a step, so none while a limb swings,
            // whose landing captures it (Stephens 2011, Table 4.1).
            ...(input.swinging.length === 0
              ? { intended: rootIntent.pose.rotation }
              : {}),
            strength: input.strength,
            ...(integral && !input.icp
              ? { bias: { x: integral.bias.x, y: 0, z: integral.bias.z } }
              : {}),
            ...(input.omega !== undefined ? { omega: input.omega } : {}),
            ...(input.icp
              ? {
                  icp: {
                    state: input.icp.state,
                    ...(input.icp.desired
                      ? { desired: input.icp.desired }
                      : {}),
                    swinging: input.swinging.length > 0,
                  },
                }
              : {}),
          })
        : undefined;
      if (!stance)
      return {
        wrench: centroidalTask({
          goals: input.goals,
          rootGoal: input.rootGoal,
          rootVelocity: rootIntent.velocity,
          stiffness: body.rootStiffness * input.strength,
          damping: body.rootDamping * input.strength,
          maximumForce: body.maximumRootForce * input.strength,
          weight: body.compensateGravity
            ? AutoMovieEngineVector3.scale(
                settings.gravity,
                body.profile.mass * input.strength * gravityScale,
              )
            : { x: 0, y: 0, z: 0 },
          torque: input.orientation,
        }),
      };
      const trace: IAutoMovieEnginePhysicalBalanceTrace = {
        kind: "root",
        seconds: input.t,
        center: { ...stance.center },
        capture: { x: stance.capture.x, z: stance.capture.z },
        pressure: { x: stance.pressure.x, z: stance.pressure.z },
        pivot: { x: stance.pivot.x, z: stance.pivot.z },
        clamped: stance.clamped,
        force: { ...stance.force },
        torque: { ...stance.torque },
      };
    // The capture-point controller carries its own integrator
    // (`physicalAngularMomentumIntegrator`) in place of this integral.
      const next: AutoMovieEnginePhysicalStanceBalance.IIntegral | undefined =
      integral && !stance.icp
        ? integrate({
            integral,
            stance,
            feet,
            supports: input.supports,
            swinging: input.swinging,
            ...(input.pushed !== undefined ? { pushed: input.pushed } : {}),
          })
        : undefined;
      const spin: IAutoMovieVector3 | undefined =
      body.rootTorque && body.rootTorque.damping > 0
        ? turningSpin(base.rotation())
        : undefined;

      function turningSpin(rotation: IAutoMovieQuaternion): IAutoMovieVector3 {
        return AutoMovieEngineVector3.add(
          rootIntent.angularVelocity,
          AutoMovieEngineVector3.scale(
            AutoMovieEnginePhysicalRotationVector.log(
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEnginePhysicalStanceBalance.saturate(
                  rotation,
                  input.intended,
                  AutoMovieEnginePhysicalStanceBalance.TORSO_ERROR,
                ),
                AutoMovieEngineQuaternion.inverse(rotation),
              ),
            ),
            turn * input.strength,
          ),
        );
      }

    // While the hip strategy turns the trunk, its spin along the strategy's
    // axis is left as it is.
      const release: IAutoMovieVector3 | undefined = stance.release;
      const held: IAutoMovieVector3 | undefined =
      spin && release
        ? AutoMovieEngineVector3.add(
            spin,
            AutoMovieEngineVector3.scale(
              release,
              AutoMovieEngineVector3.dot(base.angvel(), release) -
                AutoMovieEngineVector3.dot(spin, release),
            ),
          )
        : spin;
    // IHMC's weighted objective, its centre of pressure command's foot read as
    // that limb's contact bodies.
      const objective: AutoMovieEngineXpbdWorld.IObjective | undefined =
      stance.objective
        ? {
            force: stance.objective.force,
            ...(stance.objective.yaw ? { yaw: stance.objective.yaw } : {}),
            ...(stance.objective.pressure
              ? {
                  pressure: {
                    point: stance.objective.pressure.point,
                    weight: stance.objective.pressure.weight,
                    ...(stance.objective.pressure.limb !== undefined
                      ? { bodies: [...bodies[stance.objective.pressure.limb]!] }
                      : {}),
                  },
                }
              : {}),
          }
        : undefined;
      return {
        wrench: {
          origin,
          force: stance.force,
          torque: stance.torque,
          ...(held ? { spin: held } : {}),
          ...(objective ? { objective } : {}),
        },
        ...(next ? { integral: next } : {}),
        ...(release ? { release } : {}),
        ...(stance.icp ? { icp: stance.icp } : {}),
        trace,
      };
    };
  }

  /** What every control step of a body shares. */
  export interface IPrepareInput {
    /** Gravity and floor settings of the simulation. */
    settings: Pick<
      IAutoMoviePhysicalSimulationInput.IInput,
      "gravity" | "floor"
    >;
    /** Admitted body and physical controller settings. */
    body: IAutoMoviePhysicalSimulationInput.IBody;
    /** Native segments keyed by bone. */
    segments: readonly AutoMovieEngineXpbdBody[];
    /** Native body at the root. */
    base: AutoMovieEngineXpbdBody;
    /** Root bone identifier. */
    root: string;
    /** The limbs a stance is named from. */
    limbs: readonly IAutoMovieFootfallPattern.ILimb[];
    /** The integration duration, seconds. */
    dt: number;
  }

  /** Inputs for one control step. */
  export interface IInput {
    /** Sampled authored root target. */
    rootIntent: IAutoMovieSamplePhysicalTarget.IResult;
    /** World-space root goal. */
    rootGoal: IAutoMovieVector3;
    /** Current controller strength. */
    strength: number;
    /** The places in the prepared limbs of those admitted in the stance. */
    stance: readonly number[];
    /** Foot seating data by endpoint bone. */
    seating?: Readonly<Record<string, IInputSeatingEntry>>;
    /** Planted foot frames by endpoint bone. */
    planted?: Readonly<Record<string, IAutoMovieRigidTransform>>;
    /** Current centre of mass. */
    center?: IAutoMovieVector3;
    /** Whether the current push has landed. */
    landed?: boolean;
    /** Previous centre-of-pressure integral. */
    integral?: Readonly<AutoMovieEnginePhysicalStanceBalance.IIntegral>;
    /** Capture-point feedback state and optional desired motion. */
    icp?: IInputIcp;
    /** Pendulum frequency when supplied. */
    omega?: number;
    /** Whether the body is responding to a push. */
    pushed?: boolean;
    /** Measured supports admitted to the demand. */
    supports: readonly IAutoMovieCollectPhysicalSupports.ISupport[];
    /** Endpoint bones currently in swing. */
    swinging: readonly string[];
    /** Requested root moment. */
    moment: IAutoMovieVector3;
    /** Root orientation servo moment. */
    orientation: IAutoMovieVector3;
    /** Intended world root orientation. */
    intended: IAutoMovieQuaternion;
    /** Sampled targets keyed by bone. */
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>;
    /** Current simulation time in seconds. */
    t: number;
  }

  /** The icp object of {@link IInput}. */
  export interface IInputIcp {
    /** The capture-point controller's state before the step. */
    state: AutoMovieEnginePhysicalIcpController.IState;
    /**
     * The planned capture point and its rate this substep; absent for the
     * authored centre of mass's at rest.
     */
    desired?: IInputIcpDesired;
  }

  /** The internal demand's result. */
  export interface IResult {
    /** The momentum task's wrench, before its support transitions. */
    wrench: AutoMovieEngineXpbdWorld.IRootTask;
    /**
     * The centre-of-pressure integral after this step, while one is kept and a
     * stance is planted.
     */
    integral?: AutoMovieEnginePhysicalStanceBalance.IIntegral;
    /**
     * The world axis, unit length, the stance's hip strategy turns the trunk
     * about this step, which the stance hips release; absent without it.
     */
    release?: IAutoMovieVector3;

    /** The biped's capture-point feedback controller's next state, when it ran. */
    icp?: AutoMovieEnginePhysicalIcpController.IState;

    /** The stance's demand as traced, while a stance is planted. */
    trace?: IAutoMovieEnginePhysicalBalanceTrace;
  }

  /**
   * Prepare the centre-of-pressure integral after one step of the stance's
   * demand (`AutoMovieEnginePhysicalStanceBalance.prepareIntegrate`): the realized
   * centre of pressure from the measured contacts weighted by their normal
   * impulses, the swinging limbs as the key whose change resets the bias, and
   * the command kept for the step choice, since a limb whose remaining supports
   * hold it can be unloaded at once (`AutoMovieEnginePhysicalBalance.assess`).
   *
   * @param dt The integration duration, seconds.
   * @returns From the integral, the stance's demand, the stance feet's shares,
   *   the measured supports, the lifted limbs and whether a push lands, the
   *   integral after the step; the input is never written.
   */
  export function prepareIntegrate(
    dt: number,
  ): (
    input: IIntegrateInput,
  ) => AutoMovieEnginePhysicalStanceBalance.IIntegral {
    const advance: ReturnType<
      typeof AutoMovieEnginePhysicalStanceBalance.prepareIntegrate
    > = AutoMovieEnginePhysicalStanceBalance.prepareIntegrate(dt);
    return (
      input: IIntegrateInput,
    ): AutoMovieEnginePhysicalStanceBalance.IIntegral => {
      const { integral } = input;
      const swung: string | undefined =
      input.swinging.length > 0 ? input.swinging.join("+") : undefined;
      let weight: number = 0;
      let realized: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const support of input.supports)
      if (support.pressure && support.impulse > 0) {
        weight += support.impulse;
        realized = AutoMovieEngineVector3.add(
          realized,
          AutoMovieEngineVector3.scale(support.pressure, support.impulse),
        );
      }
      return {
      ...advance({
      state: integral,
      result: input.stance,
      frozen:
        input.stance.clamped ||
        !!input.pushed ||
        input.swinging.length > 0 ||
        weight <= 0 ||
        input.feet.some(
          (foot: IIntegrateInputFoot): boolean =>
            foot.flat < 1 || foot.bearing < 1,
        ),
      reset: integral.swing !== swung,
      ...(weight > 0
        ? { real: AutoMovieEngineVector3.scale(realized, 1 / weight) }
        : {}),
      }),
      swing: swung,
      command: {
        x: input.stance.pressure.x,
        z: input.stance.pressure.z,
      },
    };
    };
  }

  /** The `desired` of `IInputIcp`. */
  export interface IInputIcpDesired {
    /** The planned capture point this substep, world x and z, metres. */
    position: IInputIcpDesiredPosition;
    /** The planned capture point's rate, world x and z, metres per second. */
    velocity: IInputIcpDesiredVelocity;
  }

  /** The `input` argument of the prepared integral. */
  export interface IIntegrateInput {
    /** The integral before the step; never written. */
    integral: Readonly<AutoMovieEnginePhysicalStanceBalance.IIntegral>;
    /** The stance's demand this step. */
    stance: AutoMovieEnginePhysicalStanceDemand.IResult;
    /** The stance feet's shares; any share below one freezes the integral. */
    feet: readonly IIntegrateInputFoot[];
    /**
     * The measured supports, whose centres of pressure weighted by their normal
     * impulses give the realized centre of pressure.
     */
    supports: readonly IAutoMovieCollectPhysicalSupports.ISupport[];
    /** The lifted limbs; a change of this set resets the bias. */
    swinging: readonly string[];
    /** Whether a push lands this step, which freezes the integral. */
    pushed?: boolean;
  }

  /** The `seating` of `IInput`. */
  export interface IInputSeatingEntry {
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
  }

  /** The `position` of `desired` of `IInputIcp`. */
  export interface IInputIcpDesiredPosition {
    /** The world x coordinate, metres. */
    x: number;
    /** The world z coordinate, metres. */
    z: number;
  }

  /** The `velocity` of `desired` of `IInputIcp`. */
  export interface IInputIcpDesiredVelocity {
    /** The world x velocity, metres per second. */
    x: number;
    /** The world z velocity, metres per second. */
    z: number;
  }

  /** One element of `feet` of `IIntegrateInput`. */
  export interface IIntegrateInputFoot {
    /** The foot's bearing share, in [0, 1]. */
    bearing: number;
    /** The foot's flatness share, in [0, 1]. */
    flat: number;
  }
}
