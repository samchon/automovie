import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalSegment,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import type { AutoMovieEnginePhysicalRootDemand } from "../../physics/AutoMovieEnginePhysicalRootDemand";
import type { AutoMovieEnginePhysicalStanceBalance } from "../../physics/AutoMovieEnginePhysicalStanceBalance";
import type { AutoMovieEnginePhysicalStanceDemand } from "../../physics/AutoMovieEnginePhysicalStanceDemand";
import type { AutoMovieEnginePhysicalStanceSwing } from "../../physics/AutoMovieEnginePhysicalStanceSwing";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import type { IAutoMovieEnginePhysicalBalanceTrace } from "../../physics/IAutoMovieEnginePhysicalBalanceTrace";
import { preparePhysicalSupportFootprint } from "../physical-balance/preparePhysicalSupportFootprint";
import { readNativePhysicalSupportPose } from "../physical-balance/readNativePhysicalSupportPose";
import { physicalSegmentIndex } from "../physical-geometry/physicalSegmentIndex";
import { rotationVectorLog } from "../physical-rotation-vector/rotationVectorLog";
import { preparePhysicalRootDemandIntegrate } from "./preparePhysicalRootDemandIntegrate";
import { PHYSICAL_STANCE_BALANCE_TORSO_ERROR } from "../physical-stance/PHYSICAL_STANCE_BALANCE_TORSO_ERROR";
import { add } from "../vectors/vector3";
import { dot } from "../vectors/vector3";
import { inverse } from "../rotation/quaternion";
import { multiply } from "../rotation/quaternion";
import { preparePhysicalBalanceCentroidalTask } from "../physical-balance/preparePhysicalBalanceCentroidalTask";
import { preparePhysicalStanceDemand } from "../physical-stance/preparePhysicalStanceDemand";
import { preparePhysicalStanceSwingMomentum } from "../physical-stance/preparePhysicalStanceSwingMomentum";
import { preparePhysicalSupportPoint } from "../physical-shape-reads/preparePhysicalSupportPoint";
import { saturatePhysicalStanceBalance } from "../physical-stance/saturatePhysicalStanceBalance";
import { scale } from "../vectors/vector3";
import { spinPhysicalStanceSwing } from "../physical-stance/spinPhysicalStanceSwing";

/** Prepare the root's momentum demand under internal actuation and the centre-of-pressure integral after it. */
export function preparePhysicalRootDemand(
  prepared: AutoMovieEnginePhysicalRootDemand.IPrepareInput,
): (input: AutoMovieEnginePhysicalRootDemand.IInput) => AutoMovieEnginePhysicalRootDemand.IResult {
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
        preparePhysicalSupportPoint(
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
  > = preparePhysicalStanceSwingMomentum(body.profile);
  const g: number = Math.abs(settings.gravity.y);
  const gravityScale: number =
    body.mode.kind === "exaggerated" ? body.mode.gravity : 1;
  const demand: ReturnType<
    typeof AutoMovieEnginePhysicalStanceDemand.prepareDemand
  > = preparePhysicalStanceDemand({
    settings,
    body,
    limbs,
    dt: prepared.dt,
  });
  const centroidalTask: ReturnType<
    typeof AutoMovieEnginePhysicalBalance.prepareCentroidalTask
  > = preparePhysicalBalanceCentroidalTask({
    profile: body.profile,
    segments,
    root: prepared.root,
    dt: prepared.dt,
  });
  const integrate: ReturnType<typeof preparePhysicalRootDemandIntegrate> = preparePhysicalRootDemandIntegrate(
    prepared.dt,
  );
  const turn: number =
    body.rootTorque && body.rootTorque.damping > 0
      ? body.rootTorque.stiffness / body.rootTorque.damping
      : 0;
  return (input: AutoMovieEnginePhysicalRootDemand.IInput): AutoMovieEnginePhysicalRootDemand.IResult => {
    const { rootIntent, seating, integral } = input;
    const origin: IAutoMovieVector3 = base.worldCom();
    const feet: readonly AutoMovieEnginePhysicalStanceDemand.IInputFoot[] =
    input.stance.map(
      (place: number): AutoMovieEnginePhysicalStanceDemand.IInputFoot => {
        const limb: IAutoMovieFootfallPattern.ILimb = limbs[place]!;
        const seat: AutoMovieEnginePhysicalRootDemand.IInputSeatingEntry | undefined = seating?.[limb.bone];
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
    whole = add(
      whole,
      scale(segments[index]!.worldCom(), share),
    );
    const spun: IAutoMovieVector3 = momentum(segments, whole);
    const shift: IAutoMovieVector3 = spinPhysicalStanceSwing(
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
          ? scale(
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
      return add(
        rootIntent.angularVelocity,
        scale(
          rotationVectorLog(
            multiply(
              saturatePhysicalStanceBalance(
                rotation,
                input.intended,
                PHYSICAL_STANCE_BALANCE_TORSO_ERROR,
              ),
              inverse(rotation),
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
      ? add(
          spin,
          scale(
            release,
            dot(base.angvel(), release) -
              dot(spin, release),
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
