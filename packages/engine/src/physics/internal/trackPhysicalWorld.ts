import type {
  IAutoMovieAdvancePhysicalBalance,
  IAutoMovieCollectPhysicalSupports,
  IAutoMovieContactReceipt,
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
import { preparePhysicalBodyWithdrawn } from "./physicalBodyWithdrawn";
import { prepareReadPhysicalScene } from "./readPhysicalScene";
import { prepareSamplePhysicalAuthoredTargets } from "./samplePhysicalAuthoredTargets";
import { AutoMovieEnginePhysicalTracking } from "../AutoMovieEnginePhysicalTracking";

/*
 * Prepare the trackers of a bound world's bodies.
 * Returns: The reader of one substep of a step, which applies bounded PD forces
 * and equal-opposite joint torques before the fixed step; each body leaves the
 * interval's scene to the next.
 */
export function prepareTrackPhysicalWorld(
  world: AutoMovieEngineXpbdWorld,
  input: IAutoMoviePhysicalSimulationInput.IInput,
  bound: IAutoMovieEnginePhysicalBinding,
): (
  step: number,
) => (
  diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[],
  recovery: Record<string, IAutoMoviePhysicalRecoveryState>,
  contacts: readonly IAutoMovieContactReceipt[],
  t: number,
) => void {
  const readScene: ReturnType<typeof prepareReadPhysicalScene> =
    prepareReadPhysicalScene(bound);
  const bodies: ((step: number) => PhysicalBodyTrack)[] = input.bodies.map(
    (
      body: IAutoMoviePhysicalSimulationInput.IBody,
      at: number,
    ): ((step: number) => PhysicalBodyTrack) =>
      prepareTrackPhysicalBody(world, input, bound, body, at, readScene),
  );
  return (
    step: number,
  ): ((
    diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[],
    recovery: Record<string, IAutoMoviePhysicalRecoveryState>,
    contacts: readonly IAutoMovieContactReceipt[],
    t: number,
  ) => void) => {
    const tracks: PhysicalBodyTrack[] = bodies.map(
      (prepare: (step: number) => PhysicalBodyTrack): PhysicalBodyTrack =>
        prepare(step),
    );
    return (
      diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[],
      recovery: Record<string, IAutoMoviePhysicalRecoveryState>,
      contacts: readonly IAutoMovieContactReceipt[],
      t: number,
    ): void => {
      let scene: PhysicalScene | undefined;
      for (const track of tracks)
        scene = track(diagnostics, recovery, contacts, t, scene);
    };
  };
}

/*
 * The scene bodies' poses by body and bone.
 */
type PhysicalScene = Record<string, Record<string, IAutoMovieRigidTransform>>;

/*
 * Track one body at one substep of a step, given the interval's scene read so
 * far, and return the scene it leaves.
 */
type PhysicalBodyTrack = (
  diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[],
  recovery: Record<string, IAutoMoviePhysicalRecoveryState>,
  contacts: readonly IAutoMovieContactReceipt[],
  t: number,
  scene: PhysicalScene | undefined,
) => PhysicalScene | undefined;

/*
 * Prepare the tracker of one body, given its position in the input.
 */
function prepareTrackPhysicalBody(
  world: AutoMovieEngineXpbdWorld,
  input: IAutoMoviePhysicalSimulationInput.IInput,
  bound: IAutoMovieEnginePhysicalBinding,
  body: IAutoMoviePhysicalSimulationInput.IBody,
  at: number,
  readScene: ReturnType<typeof prepareReadPhysicalScene>,
): (step: number) => PhysicalBodyTrack {
  const withdrawn: (
    target: IAutoMoviePhysicalSimulationInput.ITarget,
  ) => boolean = preparePhysicalBodyWithdrawn(body, at, bound);
  const prepareAuthored: ReturnType<
    typeof prepareSamplePhysicalAuthoredTargets
  > = prepareSamplePhysicalAuthoredTargets(body, input.rate);
  const dt: number = world.timestep;
  const nativeRate: number = input.rate * input.substeps!;
  const rootAt: number = bound.order[at]![0]!;
  const root: IAutoMoviePhysicalSegment = body.profile.segments[rootAt]!;
  const base: AutoMovieEngineXpbdBody = bound.segments[at]![rootAt]!;
  const gravityVector: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    input.gravity,
    body.mode.kind === "exaggerated" ? body.mode.gravity : 1,
  );
  const limbs: IAutoMovieFootfallPattern["limbs"] =
    body.balance?.pattern.limbs ?? [];
  // Whether the support tracking reads the balance's own supports.
  const shared: boolean =
    body.supportTracking !== undefined &&
    body.supportTracking.pattern === body.balance?.pattern;
  // Whether an impulse strikes the body, by output step.
  const pushed: boolean[] = body.targets.map(
    (_: IAutoMoviePhysicalSimulationInput.ITarget, step: number): boolean =>
      input.impulses.some(
        (impulse: (typeof input.impulses)[number]): boolean =>
          impulse.body === body.id && impulse.step === step,
      ),
  );
  // Each segment's share of the body's mass, in profile segment order.
  const shares: number[] = body.profile.segments.map(
    (segment: IAutoMoviePhysicalSegment): number =>
      segment.mass / body.profile.mass,
  );
  const plantedPoses: (
    authored: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
    state: IAutoMoviePhysicalRecoveryState | undefined,
  ) => Record<string, IAutoMovieRigidTransform> = preparePlantedPoses(body);
  function supportsOf(
    pattern: IAutoMovieFootfallPattern,
    contacts: readonly IAutoMovieContactReceipt[],
    t: number,
  ): IAutoMovieCollectPhysicalSupports.ISupport[] {
    return AutoMovieEnginePhysicalSupportCollector.collect({
      world,
      body: body.id,
      profile: body.profile,
      pattern,
      segments: bound.segments[at]!,
      colliders: bound.colliders,
      contacts,
      seconds: t,
      dt,
    });
  }
  return (step: number): PhysicalBodyTrack => {
    const declared: IAutoMoviePhysicalSimulationInput.ITarget =
      body.targets[step]!;
    const authoredAt: (
      t: number,
    ) => Record<string, IAutoMovieSamplePhysicalTarget.IResult> =
      prepareAuthored(declared, step);
    return (
    diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[],
    recovery: Record<string, IAutoMoviePhysicalRecoveryState>,
    contacts: readonly IAutoMovieContactReceipt[],
    t: number,
    before: PhysicalScene | undefined,
  ): PhysicalScene | undefined => {
    const sampled: IAutoMoviePhysicalSimulationInput.ITarget =
      AutoMovieEnginePhysicalTracking.sampleTarget(
        body,
        declared,
        contacts,
        t,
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
            t,
          );
    const target: IAutoMoviePhysicalSimulationInput.ITarget = played
      ? {
          ...sampled,
          dynamicSegments: AutoMovieEnginePhysicalSpanPose.KINEMATIC,
        }
      : sampled;
    // Fully dynamic withdrawal has no authored pose authority. Retain native
    // contacts, passive constraints and force cleanup without rebuilding goals.
    if (withdrawn(target)) {
      if (bound.released[at] !== true)
        AutoMovieEnginePhysicalTracking.release(world, body, bound);
      return before;
    }
    const authoredGoals: Record<
      string,
      IAutoMovieSamplePhysicalTarget.IResult
    > = authoredAt(t);
    if (!played)
      AutoMovieEnginePhysicalSpanPose.hand(
        bound,
        body,
        recovery[body.id],
        authoredGoals,
        t,
      );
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
    const fitted: PhysicalScene | undefined = earlyFit
      ? AutoMovieEnginePhysics.trackPhysicalContactTargets(
          input,
          body,
          target,
          bound,
          step,
          goals,
          t,
          recovery[body.id]?.revision ?? 0,
          before,
          recovery[body.id],
          { contacts, recovery },
        )
      : before;
    const dynamic: string[] =
      AutoMovieEnginePhysics.advancePhysicalOwnership({
        body,
        target,
        bound,
        goals,
        tick: Math.round(t * input.rate * input.substeps!),
        nativeRate,
      });
    const rootDynamic: boolean = dynamic.includes(root.bone);
    const scene: PhysicalScene | undefined = fitted
      ? readScene(fitted, at)
      : fitted;
    for (const rigid of bound.segments[at]!) {
      rigid.resetForces();
      rigid.resetTorques();
    }
    if (body.mode.kind === "kinematic") return scene;
    if (!dynamic.length) {
      // Authored ownership is not withdrawal: clear the release while leaving
      // kinematic velocity and handoff authority intact.
      bound.released[at] = false;
      return scene;
    }
    if (AutoMovieEnginePhysicalTracking.withdrawn(target)) {
      AutoMovieEnginePhysicalTracking.release(world, body, bound);
      return scene;
    }
    const actuation: (IAutoMovieVector3 | undefined)[] | undefined =
      body.actuation === "internal"
        ? body.profile.joints.map((): undefined => undefined)
        : undefined;
    const supported: boolean =
      (actuation !== undefined || body.balance !== undefined) && rootDynamic;
    const balanceSupports: IAutoMovieCollectPhysicalSupports.ISupport[] =
      body.balance && supported
        ? supportsOf(body.balance.pattern, contacts, t)
        : [];
    const endpointSupports: IAutoMovieCollectPhysicalSupports.ISupport[] =
      body.supportTracking
        ? shared
          ? balanceSupports
          : supported
            ? supportsOf(body.supportTracking.pattern, contacts, t)
            : []
        : [];
    const supports: IAutoMovieCollectPhysicalSupports.ISupport[] =
      body.supportTracking ? endpointSupports : balanceSupports;

    const assessment: IAutoMovieAdvancePhysicalBalance.IResult | undefined =
      AutoMovieEnginePhysicalWorldBalanceTracking.track({
        world,
        input,
        bound,
        step,
        recovery,
        contacts,
        seconds: t,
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
      return scene;
    }
    bound.released[at] = false;
    const endpointGoals: typeof goals = { ...authoredGoals };
    for (const limb of limbs) {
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
          seconds: t,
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
            bound.links[at]!,
            bound.segments[at]!,
            gravityVector,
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
        planted: plantedPoses(authoredGoals, assessment?.state),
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
        pushed: pushed[step]!,
        center: AutoMovieEngineVector3.add(
          body.profile.segments.reduce(
            (
              sum: IAutoMovieVector3,
              segment: IAutoMoviePhysicalSegment,
              index: number,
            ): IAutoMovieVector3 =>
              AutoMovieEngineVector3.add(
                sum,
                AutoMovieEngineVector3.scale(
                  AutoMovieEnginePhysics.physicalSupportPoint(
                    authoredGoals[segment.bone]!.pose,
                    segment.centerOfMass,
                  ),
                  shares[index]!,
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
        seconds: t,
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
      seconds: t,
      rate: input.rate,
      nativeRate,
      revision:assessment?.state.revision ?? 0,
      root: {
        bone: root.bone,
        pose: { position: base.translation(), rotation: base.rotation() },
        dynamic: rootDynamic,
      },
    });
    const left: PhysicalScene | undefined = earlyFit
      ? scene
      : AutoMovieEnginePhysics.trackPhysicalContactTargets(
          input,
          body,
          effort,
          bound,
          step,
          goals,
          t,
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
      diagnostics,
      recovery,
      seconds: t,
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
    return left;
  };
  };
}

/*
 * Prepare the planted poses of a body's segments: authored, each support limb's
 * carriers moved by the offset a landed recovery step left it.
 */
function preparePlantedPoses(
  body: IAutoMoviePhysicalSimulationInput.IBody,
): (
  authored: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
  state: IAutoMoviePhysicalRecoveryState | undefined,
) => Record<string, IAutoMovieRigidTransform> {
  const limbs: IPlantedLimb[] = (body.balance?.pattern.limbs ?? []).map(
    (limb: IAutoMovieFootfallPattern["limbs"][number]): IPlantedLimb => ({
      bone: limb.bone,
      carriers: limb.contacts ?? [limb.bone],
    }),
  );
  return (
    authored: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
    state: IAutoMoviePhysicalRecoveryState | undefined,
  ): Record<string, IAutoMovieRigidTransform> => {
    const out: Record<string, IAutoMovieRigidTransform> = {};
    for (const [bone, goal] of Object.entries(authored)) out[bone] = goal.pose;
    for (const limb of limbs) {
      const offset: IAutoMovieVector3 | undefined = state?.offsets[limb.bone];
      if (!offset) continue;
      for (const carrier of limb.carriers)
        if (out[carrier])
          out[carrier] = {
            position: AutoMovieEngineVector3.add(
              out[carrier]!.position,
              offset,
            ),
            rotation: out[carrier]!.rotation,
          };
    }
    return out;
  };
}

/*
 * One support limb and the segments that carry its contacts.
 */
interface IPlantedLimb {
  bone: string;
  carriers: readonly string[];
}

/*
 * No balance posture is excluded when that controller is inactive.
 */
const NO_POSTURE: readonly string[] = [];
