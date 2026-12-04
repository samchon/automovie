import type {
  IAutoMovieCollectPhysicalSupports,
  IAutoMovieContactReceipt,
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalGravityTorques,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalIcpController } from "../../physics/AutoMovieEnginePhysicalIcpController";
import { AutoMovieEnginePhysicalRootTracking } from "../../physics/AutoMovieEnginePhysicalRootTracking";
import { AutoMovieEnginePhysicalSpanPose } from "../../physics/AutoMovieEnginePhysicalSpanPose";
import { AutoMovieEnginePhysicalSupportCollector } from "../../physics/AutoMovieEnginePhysicalSupportCollector";
import { AutoMovieEnginePhysicalSupportTracking } from "../../physics/AutoMovieEnginePhysicalSupportTracking";
import { AutoMovieEnginePhysicalTracking } from "../../physics/AutoMovieEnginePhysicalTracking";
import { AutoMovieEnginePhysicalWorldBalanceTracking } from "../../physics/AutoMovieEnginePhysicalWorldBalanceTracking";
import { AutoMovieEnginePhysicalWorldJointTracking } from "../../physics/AutoMovieEnginePhysicalWorldJointTracking";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../../physics/IAutoMovieEnginePhysicalBinding";
import { hasPhysicalHandoff } from "./hasPhysicalHandoff";
import { preparePhysicalBodyWithdrawn } from "../physical-settling/preparePhysicalBodyWithdrawn";
import { preparePhysicalContactTargetSeed } from "../physical-contact-targets/preparePhysicalContactTargetSeed";
import type { preparePhysicalReleaseReceiptIndex } from "../physical-contact-release/preparePhysicalReleaseReceiptIndex";
import { prepareReadPhysicalScene } from "./prepareReadPhysicalScene";
import { prepareSamplePhysicalAuthoredTargets } from "../physical-contact-targets/prepareSamplePhysicalAuthoredTargets";
import type { IPhysicalContactTrackingBody } from "../../internal/physical-contact-tracking/IPhysicalContactTrackingBody";
import { prepareTrackPhysicalCoupledTargets } from "../../internal/physical-contact-tracking/prepareTrackPhysicalCoupledTargets";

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
  supportReceipts?: SupportReceipts,
  prepareReleaseSampler?: preparePhysicalReleaseReceiptIndex.PreparePhysicalReleaseSampler,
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
  const preparedBodies = input.bodies.map((body, index): IPhysicalContactTrackingBody => ({
    body,
    index,
    seed: preparePhysicalContactTargetSeed(body, index, bound),
    sample: prepareReleaseSampler?.(body.id) ??
      AutoMovieEnginePhysicalTracking.prepareSampleTarget(body),
    supports: AutoMovieEnginePhysics.preparePhysicalContactSupportGoals(
      body,
      input.floor,
      input.contactTolerance!,
      input.rate,
    ),
  }));
  const trackCoupled = bound.coupling === undefined
    ? undefined
    : prepareTrackPhysicalCoupledTargets(input, bound, preparedBodies);
  const bodies: ((step: number) => PhysicalBodyTrack)[] = preparedBodies.map(
    (body): ((step: number) => PhysicalBodyTrack) =>
      prepareTrackPhysicalBody(
        world,
        input,
        bound,
        body,
        readScene,
        trackCoupled,
        supportReceipts,
      ),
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

/** Recent floor receipts for one body in contact-ledger order. */
type SupportReceipts = (
  body: string,
  t: number,
) => readonly IAutoMovieContactReceipt[];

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
  preparedBody: IPhysicalContactTrackingBody,
  readScene: ReturnType<typeof prepareReadPhysicalScene>,
  trackCoupled: ReturnType<typeof prepareTrackPhysicalCoupledTargets> | undefined,
  supportReceipts: SupportReceipts | undefined,
): (step: number) => PhysicalBodyTrack {
  const { body, index: at, sample: sampleTarget } = preparedBody;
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
  const plantedLimbs: IPhysicalBodyPoint[] = limbs.map(
    (limb: IAutoMovieFootfallPattern.ILimb): IPhysicalBodyPoint => ({
      bone: limb.bone,
      point: AutoMovieEnginePhysics.preparePhysicalSupportPoint(limb.localPoint),
    }),
  );
  const centers: IPhysicalBodyCenterPoint[] = body.profile.segments.map(
    (segment: IAutoMoviePhysicalSegment): IPhysicalBodyCenterPoint => ({
      bone: segment.bone,
      point: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
        segment.centerOfMass,
      ),
      share: segment.mass / body.profile.mass,
    }),
  );
  const segments: readonly AutoMovieEngineXpbdBody[] = bound.segments[at]!;
  // Whether the support tracking reads the balance's own supports.
  const shared: boolean =
    body.supportTracking !== undefined &&
    body.supportTracking.pattern === body.balance?.pattern;
  const plantedPoses: (
    authored: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
    state: IAutoMoviePhysicalRecoveryState | undefined,
  ) => Record<string, IAutoMovieRigidTransform> = preparePlantedPoses(body);
  function prepareSupports(
    pattern: IAutoMovieFootfallPattern,
  ): ReturnType<typeof AutoMovieEnginePhysicalSupportCollector.prepareCollect> {
    return AutoMovieEnginePhysicalSupportCollector.prepareCollect({
      world,
      body: body.id,
      profile: body.profile,
      pattern,
      segments,
      colliders: bound.colliders,
      dt,
    });
  }
  const balanceSupportsAt: ReturnType<typeof prepareSupports> | undefined = body.balance
    ? prepareSupports(body.balance.pattern)
    : undefined;
  const endpointSupportsAt: ReturnType<typeof prepareSupports> | undefined = body.supportTracking && !shared
    ? prepareSupports(body.supportTracking.pattern)
    : undefined;
  const release: () => void =
    AutoMovieEnginePhysicalTracking.prepareRelease(world, body, bound);
  const play: ReturnType<typeof AutoMovieEnginePhysicalSpanPose.preparePlay> =
    AutoMovieEnginePhysicalSpanPose.preparePlay(bound, body);
  const hand: ReturnType<typeof AutoMovieEnginePhysicalSpanPose.prepareHand> =
    AutoMovieEnginePhysicalSpanPose.prepareHand(bound, body);
  const spanPose: ReturnType<typeof AutoMovieEnginePhysicalSpanPose.preparePose> =
    AutoMovieEnginePhysicalSpanPose.preparePose(body);
  const trackContacts: ReturnType<
    typeof AutoMovieEnginePhysics.prepareTrackPhysicalContactTargets
  > = AutoMovieEnginePhysics.prepareTrackPhysicalContactTargets(
    input,
    preparedBody,
    bound,
    readScene,
    trackCoupled,
  );
  const advanceOwnership: ReturnType<
    typeof AutoMovieEnginePhysics.prepareAdvancePhysicalOwnership
  > = AutoMovieEnginePhysics.prepareAdvancePhysicalOwnership({
    body,
    bound,
    nativeRate,
  });
  const prepareBalance: ReturnType<
    typeof AutoMovieEnginePhysicalWorldBalanceTracking.prepareTrack
  > = AutoMovieEnginePhysicalWorldBalanceTracking.prepareTrack({
    world,
    input,
    bound,
    body,
    at,
    dt,
  });
  const trackBalanceTargets: ReturnType<
    typeof AutoMovieEnginePhysics.prepareTrackPhysicalBalanceTargets
  > | undefined = body.balance
    ? AutoMovieEnginePhysics.prepareTrackPhysicalBalanceTargets({
        settings: input,
        body,
        bound,
        root,
      })
    : undefined;
  const gravityTorques: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalGravityTorques
  > | undefined = body.compensateGravity
    ? AutoMovieEnginePhysics.preparePhysicalGravityTorques(
        body.profile,
        bound.gravityOrder[at]!,
        bound.links[at]!,
        gravityVector,
      )
    : undefined;
  const trackSupports: ReturnType<
    typeof AutoMovieEnginePhysicalSupportTracking.prepareTrack
  > = AutoMovieEnginePhysicalSupportTracking.prepareTrack({
    body,
    segments,
    dt,
    floor: input.floor,
    tolerance: input.contactTolerance!,
  });
  const trackRoot: ReturnType<
    typeof AutoMovieEnginePhysicalRootTracking.prepareTrack
  > = AutoMovieEnginePhysicalRootTracking.prepareTrack({
    settings: input,
    body,
    bound,
    base,
    dt,
  });
  const trackRootSupports: ReturnType<
    typeof AutoMovieEnginePhysics.prepareTrackPhysicalRootSupportTargets
  > = AutoMovieEnginePhysics.prepareTrackPhysicalRootSupportTargets(
    { body, bound, rate: input.rate, nativeRate },
    root.bone,
  );
  const trackJoints: ReturnType<
    typeof AutoMovieEnginePhysicalWorldJointTracking.prepareTrack
  > = AutoMovieEnginePhysicalWorldJointTracking.prepareTrack({
    world,
    input,
    bound,
    body,
  });
  const impulseSteps = new Set<number>();
  for (const impulse of input.impulses)
    if (impulse.body === body.id && !Number.isNaN(impulse.step))
      impulseSteps.add(impulse.step);
  return (step: number): PhysicalBodyTrack => {
    const pushed = impulseSteps.has(step);
    const declared: IAutoMoviePhysicalSimulationInput.ITarget =
      body.targets[step]!;
    const authoredAt: (
      t: number,
    ) => Record<string, IAutoMovieSamplePhysicalTarget.IResult> =
      prepareAuthored(declared, step);
    const assessBalance = prepareBalance(authoredAt);
    return (
    diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[],
    recovery: Record<string, IAutoMoviePhysicalRecoveryState>,
    contacts: readonly IAutoMovieContactReceipt[],
    t: number,
    before: PhysicalScene | undefined,
  ): PhysicalScene | undefined => {
      const released: boolean = bound.contactReleased[at] === true;
      const sampled = sampleTarget(declared, contacts, t, released);
      if (sampled.released && !released) {
        bound.contactReleased[at] = true;
        bound.contactReleaseOrder.push(at);
      }

    // A biped's prepared disturbance response plays between its branch
    // points: the body is authored from it, every segment kinematic
    // (`preparePhysicalDisturbanceSpan`, `AutoMovieEnginePhysicalSpanPose`).
      const played:
      | AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample
      | undefined =
      body.mode.kind === "kinematic" ? undefined : play(recovery[body.id], t);
      const target: IAutoMoviePhysicalSimulationInput.ITarget = played
        ? {
            ...sampled.target,
            dynamicSegments: AutoMovieEnginePhysicalSpanPose.KINEMATIC,
          }
        : sampled.target;
    // Fully dynamic withdrawal has no authored pose authority. Retain native
    // contacts, passive constraints and force cleanup without rebuilding goals.
      if (withdrawn(target)) {
        if (bound.released[at] !== true) release();
        return before;
      }
      const authoredGoals: Record<
      string,
      IAutoMovieSamplePhysicalTarget.IResult
    > = authoredAt(t);
      if (!played) hand(recovery[body.id], authoredGoals, t);
      const earlyFit: boolean =
      body.mode.kind === "kinematic" ||
      target.dynamicSegments !== undefined ||
      hasPhysicalHandoff(bound.handoffs[at]);
      let goals: typeof authoredGoals = played
        ? spanPose(authoredGoals, played)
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
      let fitted: PhysicalScene | undefined = before;
      if (earlyFit) {
        const tracked = trackContacts(
          target,
          step,
          t,
          recovery[body.id]?.revision ?? 0,
          before,
          recovery[body.id],
          { contacts, recovery },
        );
        if (tracked.planned) bound.contactTargets[at] = tracked.planned;
        Object.assign(goals, tracked.goals);
        fitted = tracked.scene;
      }
      const owned = advanceOwnership({
        target,
        goals,
        tick: Math.round(t * input.rate * input.substeps!),
      });
      const dynamic: string[] = owned.selected;
      goals = owned.goals;
      bound.dynamic[at] = dynamic;
      bound.handoffs[at] = owned.transitions;
      bound.ownership.push(...owned.ownership);
      const rootDynamic: boolean = dynamic.includes(root.bone);
      const scene: PhysicalScene | undefined = fitted
        ? readScene(fitted, at)
        : fitted;
      for (const rigid of segments) {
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
        release();
        return scene;
      }
      let actuation: (IAutoMovieVector3 | undefined)[] | undefined =
      body.actuation === "internal"
        ? body.profile.joints.map((): undefined => undefined)
        : undefined;
      const supported: boolean =
      (actuation !== undefined || body.balance !== undefined) && rootDynamic;
      const recent: readonly IAutoMovieContactReceipt[] =
      supported && (balanceSupportsAt !== undefined || endpointSupportsAt !== undefined)
        ? (supportReceipts?.(body.id, t) ?? contacts)
        : contacts;
      const balanceSupports: IAutoMovieCollectPhysicalSupports.ISupport[] =
      supported ? (balanceSupportsAt?.(recent, t) ?? []) : [];
      const endpointSupports: IAutoMovieCollectPhysicalSupports.ISupport[] =
      body.supportTracking
        ? shared
          ? balanceSupports
          : supported
            ? endpointSupportsAt!(recent, t)
            : []
        : [];
      const supports: IAutoMovieCollectPhysicalSupports.ISupport[] =
      body.supportTracking ? endpointSupports : balanceSupports;

      const assessment: AutoMovieEnginePhysicalBalance.IAdvanceResult | undefined =
      assessBalance({
        state: recovery[body.id],
        contacts,
        t,
        target,
        authoredGoals,
        rootDynamic,
        actuation,
        balanceSupports,
      });
      if (assessment) {
        recovery[body.id] = assessment.state;
        actuation = assessment.actuation ?? actuation;
      }
      const balance: number = assessment?.rootStrength ?? 1;
      const effort: IAutoMoviePhysicalSimulationInput.ITarget = {
        ...target,
        strength: target.strength * balance,
      };
      if (AutoMovieEnginePhysicalTracking.withdrawn(effort)) {
        release();
        return scene;
      }
      bound.released[at] = false;
      const endpointGoals: typeof goals = { ...authoredGoals };
      for (const limb of plantedLimbs) {
        const point: IAutoMovieVector3 | undefined = assessment?.goals[limb.bone];
        if (point) {
          endpointGoals[limb.bone] = AutoMovieEnginePhysics.copyPhysicalTarget(
          endpointGoals[limb.bone]!,
        );
          endpointGoals[limb.bone]!.pose.position = AutoMovieEngineVector3.add(
          endpointGoals[limb.bone]!.pose.position,
          AutoMovieEngineVector3.subtract(
            point,
            limb.point(endpointGoals[limb.bone]!.pose),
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
      if (assessment && trackBalanceTargets) {
        const lifted = AutoMovieEnginePhysics.physicalRecoveryLifted(
          assessment.state,
        );
        const lowering = trackBalanceTargets({
          step,
          seconds: t,
          target: effort,
          planted: balanceSupports
            .filter(
              (support: (typeof supports)[number]): boolean =>
                !lifted.includes(support.bone),
            )
            .map((support: (typeof supports)[number]): string => support.bone),
          state: assessment.state,
          ...(assessment.swing ? { path: assessment.swing } : {}),
        });
        bound.planned[at] = lowering.planned;
        Object.assign(goals, lowering.goals);
        rootIntent.pose.position.y -= lowering.rootDrop;
        rootIntent.velocity.y -= lowering.rootDropVelocity;
      }
      const gravity: IAutoMoviePhysicalGravityTorques.IResult =
      gravityTorques?.(segments) ?? { joints: [], root: { x: 0, y: 0, z: 0 } };
      trackSupports({
        target: effort,
        goals: endpointGoals,
        recoveryBones: AutoMovieEnginePhysics.physicalRecoveryLifted(
          recovery[body.id],
        ),
        actuation,
        constrained: endpointSupports.map(
          (support: (typeof endpointSupports)[number]): string => support.bone,
        ),
        dynamic,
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
      trackRoot({
        goals,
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
        pushed,
        center: AutoMovieEngineVector3.add(
          centers.reduce(
            (
              sum: IAutoMovieVector3,
              segment: IPhysicalBodyCenterPoint,
            ): IAutoMovieVector3 =>
              AutoMovieEngineVector3.add(
                sum,
                AutoMovieEngineVector3.scale(
                  segment.point(authoredGoals[segment.bone]!.pose),
                  segment.share,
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
        t,
      });
      if (assessment && rooted.integral)
      Object.assign(assessment.state.pressure!, rooted.integral);
      if (assessment && rooted.icp)
      Object.assign(assessment.state.icp!, rooted.icp);
      if (rooted.supportWrench) bound.supportWrenches.push(rooted.supportWrench);
      const posture: readonly string[] = assessment
        ? bound.posture[at]!
        : NO_POSTURE;
      const rootedSupport = trackRootSupports({
        target,
        excluded: posture,
        step,
        seconds: t,
        revision:assessment?.state.revision ?? 0,
        root: {
          bone: root.bone,
          pose: { position: base.translation(), rotation: base.rotation() },
          dynamic: rootDynamic,
        },
      });
      if (rootedSupport) {
        bound.supportPlanned[at] = rootedSupport.planned;
        Object.assign(goals, rootedSupport.goals);
      }
      let left: PhysicalScene | undefined = scene;
      if (!earlyFit) {
        const tracked = trackContacts(
          effort,
          step,
          t,
          assessment?.state.revision ?? 0,
          scene,
          assessment?.state,
          { contacts, recovery },
        );
        if (tracked.planned) bound.contactTargets[at] = tracked.planned;
        Object.assign(goals, tracked.goals);
        left = tracked.scene;
      }
      diagnostics.push(...trackJoints({
      step,
      recovery,
      time: t,
      target,
      effort,
      authoredGoals,
      goals,
      dynamic,
      actuation,
      assessment,
      rooted,
      gravity,
    }));
      return left;
    };
  };
}

interface IPhysicalBodyPoint {
  bone: string;
  point: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalSupportPoint>;
}

interface IPhysicalBodyCenterPoint extends IPhysicalBodyPoint {
  share: number;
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
    const out: Record<string, IAutoMovieRigidTransform> = Object.create(null);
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
