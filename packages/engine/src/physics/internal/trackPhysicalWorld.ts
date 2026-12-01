import type {
  IAutoMovieAdvancePhysicalBalance,
  IAutoMovieCollectPhysicalSupports,
  IAutoMovieContactReceipt,
  IAutoMovieEntry,
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalGravityTorques,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieTrackPhysicalBalanceTargets,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalIcpController } from "../AutoMovieEnginePhysicalIcpController";
import { AutoMovieEnginePhysicalRootTracking } from "../AutoMovieEnginePhysicalRootTracking";
import { AutoMovieEnginePhysicalSpanPose } from "../AutoMovieEnginePhysicalSpanPose";
import { AutoMovieEnginePhysicalSupportCollector } from "../AutoMovieEnginePhysicalSupportCollector";
import { AutoMovieEnginePhysicalSupportTracking } from "../AutoMovieEnginePhysicalSupportTracking";
import { AutoMovieEnginePhysicalWorldBalanceTracking } from "../AutoMovieEnginePhysicalWorldBalanceTracking";
import { AutoMovieEnginePhysicalWorldJointTracking } from "../AutoMovieEnginePhysicalWorldJointTracking";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../AutoMovieEngineXpbdWorld";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../IAutoMovieEnginePhysicalBinding";
import { hasPhysicalHandoff } from "./hasPhysicalHandoff";
import { physicalBodyWithdrawn } from "./physicalBodyWithdrawn";
import { readPhysicalScene } from "./readPhysicalScene";
import { samplePhysicalAuthoredTargets } from "./samplePhysicalAuthoredTargets";
import { AutoMovieEnginePhysicalTracking } from "../AutoMovieEnginePhysicalTracking";

/*
 * Apply bounded PD forces and equal-opposite joint torques before the fixed
 * step.
 */
export function trackPhysicalWorld(
  world: AutoMovieEngineXpbdWorld,
  input: IAutoMoviePhysicalSimulationInput.IInput,
  bound: IAutoMovieEnginePhysicalBinding,
  step: number,
  softened: IAutoMovieEntry<string, number>[],
  diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[],
  recovery: Record<string, IAutoMoviePhysicalRecoveryState>,
  contacts: readonly IAutoMovieContactReceipt[],
  seconds: number,
): void {
  const dt: number = world.timestep;
  let scene:
    | Record<string, Record<string, IAutoMovieRigidTransform>>
    | undefined;
  for (const [at, body] of input.bodies.entries()) {
    const sampled: IAutoMoviePhysicalSimulationInput.ITarget =
      AutoMovieEnginePhysicalTracking.sampleTarget(
        body,
        body.targets[step]!,
        contacts,
        seconds,
        bound.contactReleased,
      );

    // A biped's prepared disturbance response plays between its branch
    // points: the body is authored from it, every segment kinematic
    // (`preparePhysicalDisturbanceSpan`, `AutoMovieEnginePhysicalSpanPose`).
    const played:
      | AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample
      | undefined =
      body.mode.kind === "kinematic"
        ? undefined
        : AutoMovieEnginePhysicalSpanPose.play(
            bound,
            body,
            recovery[body.id],
            seconds,
          );
    const target: IAutoMoviePhysicalSimulationInput.ITarget = played
      ? {
          ...sampled,
          dynamicSegments: AutoMovieEnginePhysicalSpanPose.KINEMATIC,
        }
      : sampled;
    // Fully dynamic withdrawal has no authored pose authority. Retain native
    // contacts, passive constraints and force cleanup without rebuilding goals.
    if (physicalBodyWithdrawn(body, target, bound)) {
      if (bound.released[at] !== true)
        AutoMovieEnginePhysicalTracking.release(world, body, bound);
      continue;
    }
    const authoredGoals: Record<
      string,
      IAutoMovieSamplePhysicalTarget.IResult
    > = samplePhysicalAuthoredTargets(
      body,
      target,
      bound,
      step,
      seconds,
      input.rate,
    );
    if (!played)
      AutoMovieEnginePhysicalSpanPose.hand(
        bound,
        body,
        recovery[body.id],
        authoredGoals,
        seconds,
      );
    const root: IAutoMoviePhysicalSegment = bound.order[at]![0]!;
    const earlyFit: boolean =
      body.mode.kind === "kinematic" ||
      target.dynamicSegments !== undefined ||
      hasPhysicalHandoff(bound.handoffs[at]);
    const goals: typeof authoredGoals = played
      ? AutoMovieEnginePhysicalSpanPose.pose({
          body,
          goals: authoredGoals,
          sample: played,
        })
      : { ...authoredGoals };
    // The root's intent, an owned copy of its authored goal: the trackers
    // write into it.
    const intent: IAutoMovieSamplePhysicalTarget.IResult =
      authoredGoals[root.bone]!;
    const rootIntent: IAutoMovieSamplePhysicalTarget.IResult = {
      ...intent,
      pose: {
        ...intent.pose,
        position: { ...intent.pose.position },
        rotation: { ...intent.pose.rotation },
      },
      velocity: { ...intent.velocity },
      angularVelocity: { ...intent.angularVelocity },
    };
    if (earlyFit)
      scene = AutoMovieEnginePhysics.trackPhysicalContactTargets(
        input,
        body,
        target,
        bound,
        step,
        goals,
        seconds,
        recovery[body.id]?.revision ?? 0,
        scene,
        recovery[body.id],
        { contacts, recovery },
      );
    const dynamic: string[] =
      AutoMovieEnginePhysics.advancePhysicalOwnership({
        body,
        target,
        bound,
        goals,
        tick: Math.round(seconds * input.rate * input.substeps!),
        nativeRate: input.rate * input.substeps!,
      });
    const rootDynamic: boolean = dynamic.includes(root.bone);
    if (scene) scene = readPhysicalScene(bound, scene, body.id);
    for (const segment of body.profile.segments) {
      const rigid: AutoMovieEngineXpbdBody = bound.segments[at]!.find(
        (entry) => entry.key === segment.bone,
      )!.value;
      rigid.resetForces();
      rigid.resetTorques();
    }
    if (body.mode.kind === "kinematic") continue;
    if (!dynamic.length) {
      // Authored ownership is not withdrawal: clear the release while leaving
      // kinematic velocity and handoff authority intact.
      bound.released[at] = false;
      continue;
    }
    if (AutoMovieEnginePhysicalTracking.withdrawn(target)) {
      AutoMovieEnginePhysicalTracking.release(world, body, bound);
      continue;
    }
    const actuation: IAutoMovieEntry<string, IAutoMovieVector3>[] | undefined =
      body.actuation === "internal" ? [] : undefined;
    function supportsFor(
      pattern: IAutoMovieFootfallPattern,
    ): IAutoMovieCollectPhysicalSupports.ISupport[] {
      return (actuation || body.balance) && rootDynamic
        ? AutoMovieEnginePhysicalSupportCollector.collect({
            world,
            body: body.id,
            profile: body.profile,
            pattern,
            segments: bound.segments[at]!,
            colliders: bound.colliders,
            contacts,
            seconds,
            dt,
          })
        : [];
    }
    const balanceSupports: ReturnType<typeof supportsFor> = body.balance
      ? supportsFor(body.balance.pattern)
      : [];
    const endpointSupports: ReturnType<typeof supportsFor> =
      body.supportTracking
        ? body.supportTracking.pattern === body.balance?.pattern
          ? balanceSupports
          : supportsFor(body.supportTracking.pattern)
        : [];
    const supports: ReturnType<typeof supportsFor> = body.supportTracking
      ? endpointSupports
      : balanceSupports;

    const assessment: IAutoMovieAdvancePhysicalBalance.IResult | undefined =
      AutoMovieEnginePhysicalWorldBalanceTracking.track({
        world,
        input,
        bound,
        step,
        recovery,
        contacts,
        seconds,
        dt,
        body,
        target,
        authoredGoals,
        rootDynamic,
        actuation,
        balanceSupports,
      });
    const balance: number = assessment?.rootStrength ?? 1;
    const effort: IAutoMoviePhysicalSimulationInput.ITarget = {
      ...target,
      strength: target.strength * balance,
    };
    if (AutoMovieEnginePhysicalTracking.withdrawn(effort)) {
      AutoMovieEnginePhysicalTracking.release(world, body, bound);
      continue;
    }
    bound.released[at] = false;
    const endpointGoals: typeof goals = { ...authoredGoals };
    for (const limb of body.balance?.pattern.limbs ?? []) {
      const point: IAutoMovieVector3 | undefined = assessment?.goals[limb.bone];
      if (point) {
        endpointGoals[limb.bone] = AutoMovieEnginePhysics.copyPhysicalTarget(
          endpointGoals[limb.bone]!,
        );
        endpointGoals[limb.bone]!.pose.position = AutoMovieEngineVector3.add(
          endpointGoals[limb.bone]!.pose.position,
          AutoMovieEngineVector3.subtract(
            point,
            AutoMovieEnginePhysics.physicalSupportPoint(
              endpointGoals[limb.bone]!.pose,
              limb.localPoint,
            ),
          ),
        );
      }
    }
    if (assessment?.state.rootOffset)
      rootIntent.pose.position = AutoMovieEngineVector3.add(
        rootIntent.pose.position,
        assessment.state.rootOffset,
      );
    if (assessment?.state.rootOffset)
      for (const [bone, goal] of Object.entries(goals)) {
        goals[bone] = AutoMovieEnginePhysics.copyPhysicalTarget(goal);
        goals[bone]!.pose.position = AutoMovieEngineVector3.add(
          goal.pose.position,
          assessment.state.rootOffset,
        );
      }
    if (assessment && body.balance) {
      const lowering: IAutoMovieTrackPhysicalBalanceTargets.IResult =
        AutoMovieEnginePhysics.trackPhysicalBalanceTargets({
          settings: input,
          body,
          bound,
          step,
          seconds,
          root,
          goals,
          target: effort,
          planted: balanceSupports
            .filter(
              (support: (typeof supports)[number]): boolean =>
                !AutoMovieEnginePhysics.physicalRecoveryLifted(assessment.state).includes(
                  support.bone,
                ),
            )
            .map((support: (typeof supports)[number]): string => support.bone),
          state: assessment.state,
          ...(assessment.swing ? { path: assessment.swing } : {}),
        });
      rootIntent.pose.position.y -= lowering.rootDrop;
      rootIntent.velocity.y -= lowering.rootDropVelocity;
    }
    const gravity: IAutoMoviePhysicalGravityTorques.IResult =
      body.compensateGravity
        ? AutoMovieEnginePhysics.physicalGravityTorques(
            body.profile,
            bound.gravityOrder[at]!,
            bound.segments[at]!,
            AutoMovieEngineVector3.scale(
              input.gravity,
              body.mode.kind === "exaggerated" ? body.mode.gravity : 1,
            ),
          )
        : { joints: [], root: { x: 0, y: 0, z: 0 } };
    AutoMovieEnginePhysicalSupportTracking.track({
      body,
      target: effort,
      goals: endpointGoals,
      segments: bound.segments[at]!,
      dt,
      recoveryBones: AutoMovieEnginePhysics.physicalRecoveryLifted(recovery[body.id]),
      actuation,
      constrained: endpointSupports.map(
        (support: (typeof endpointSupports)[number]): string => support.bone,
      ),
      dynamic,
      floor: input.floor,
      tolerance: input.contactTolerance!,
    });
    const base: AutoMovieEngineXpbdBody = bound.segments[at]!.find(
        (entry) => entry.key === root.bone,
      )!.value;
    // The controllers' states begin with the body's first assessment.
    if (assessment && assessment.state.pressure === undefined)
      assessment.state.pressure = {
        bias: { x: 0, z: 0 },
        acceleration: { x: 0, z: 0 },
      };
    if (assessment && assessment.state.icp === undefined)
      assessment.state.icp = {
        ...AutoMovieEnginePhysicalIcpController.create(),
        key: "",
      };
    const rooted: AutoMovieEnginePhysicalRootTracking.IResult =
      AutoMovieEnginePhysicalRootTracking.track({
        world,
        goals,
        settings: input,
        body,
        bound,
        base,
        rootDynamic,
        rootIntent,
        target: effort,
        rootShift: assessment?.rootShift,
        landed: !!assessment?.state.landings?.length,
        planted: plantedPoses(body, authoredGoals, assessment?.state),
        seating: assessment?.state.seating,
        ...(assessment
          ? {
              integral: assessment.state.pressure!,
            }
          : {}),

        // A balancing body, whatever its contacts, balances by IHMC's
        // capture-point feedback controller on their hull, its state kept with
        // the recovery's (`AutoMovieEnginePhysicalBipedPressure`).
        ...(assessment
          ? {
              icp: assessment.state.icp!,
            }
          : {}),
        ...(assessment?.state.desired
          ? { desired: assessment.state.desired }
          : {}),
        ...(assessment?.state.omega !== undefined
          ? { omega: assessment.state.omega }
          : {}),
        pushed: input.impulses.some(
          (impulse: (typeof input.impulses)[number]): boolean =>
            impulse.body === body.id && impulse.step === step,
        ),
        center: AutoMovieEngineVector3.add(
          body.profile.segments.reduce(
            (
              sum: IAutoMovieVector3,
              segment: (typeof body.profile.segments)[number],
            ): IAutoMovieVector3 =>
              AutoMovieEngineVector3.add(
                sum,
                AutoMovieEngineVector3.scale(
                  AutoMovieEnginePhysics.physicalSupportPoint(
                    authoredGoals[segment.bone]!.pose,
                    segment.centerOfMass,
                  ),
                  segment.mass / body.profile.mass,
                ),
              ),
            { x: 0, y: 0, z: 0 },
          ),
          assessment?.state.rootOffset ?? { x: 0, y: 0, z: 0 },
        ),
        gravity: gravity.root,
        actuation,
        supports,
        recoveryBones: AutoMovieEnginePhysics.physicalRecoveryLifted(recovery[body.id]),
        requested: AutoMovieEnginePhysics.physicalRecoveryRequested(recovery[body.id]),
        step,
        seconds,
        dt,
      });
    const posture: readonly string[] = assessment
      ? bound.posture[at]!
      : NO_POSTURE;
    AutoMovieEnginePhysics.trackPhysicalRootSupportTargets({
      body,
      bound,
      target,
      goals,
      excluded: posture,
      step,
      seconds,
      rate: input.rate,
      nativeRate: input.rate * input.substeps!,
      revision: assessment?.state.revision ?? 0,
      root: {
        bone: root.bone,
        pose: { position: base.translation(), rotation: base.rotation() },
        dynamic: rootDynamic,
      },
    });
    if (!earlyFit)
      scene = AutoMovieEnginePhysics.trackPhysicalContactTargets(
        input,
        body,
        effort,
        bound,
        step,
        goals,
        seconds,
        assessment?.state.revision ?? 0,
        scene,
        assessment?.state,
        { contacts, recovery },
      );
    AutoMovieEnginePhysicalWorldJointTracking.track({
      world,
      input,
      bound,
      step,
      softened,
      diagnostics,
      recovery,
      seconds,
      body,
      target,
      effort,
      authoredGoals,
      goals,
      dynamic,
      actuation,
      assessment,
      rooted,
      gravity,
    });
  }
}

/*
 * The planted poses of a body's segments: authored, each support limb's
 * carriers moved by the offset a landed recovery step left it.
 */
function plantedPoses(
  body: IAutoMoviePhysicalSimulationInput.IBody,
  authored: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
  state: IAutoMoviePhysicalRecoveryState | undefined,
): Record<string, IAutoMovieRigidTransform> {
  const out: Record<string, IAutoMovieRigidTransform> = {};
  for (const [bone, goal] of Object.entries(authored)) out[bone] = goal.pose;
  for (const limb of body.balance?.pattern.limbs ?? []) {
    const offset: IAutoMovieVector3 | undefined = state?.offsets[limb.bone];
    if (!offset) continue;
    for (const carrier of limb.contacts ?? [limb.bone])
      if (out[carrier])
        out[carrier] = {
          position: AutoMovieEngineVector3.add(out[carrier]!.position, offset),
          rotation: out[carrier]!.rotation,
        };
  }
  return out;
}

/*
 * No balance posture is excluded when that controller is inactive.
 */
const NO_POSTURE: readonly string[] = [];
