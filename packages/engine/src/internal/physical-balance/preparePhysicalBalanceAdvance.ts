import type {
  IAutoMovieCollectPhysicalSupports,
  IAutoMoviePhysicalRecoveryState,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalSupportCollector } from "../../physics/AutoMovieEnginePhysicalSupportCollector";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { physicalSegmentIndex } from "../physical-geometry/physicalSegmentIndex";
import { prepareAccumulatePhysicalMotorTorques } from "../physical-joint-actuation/prepareAccumulatePhysicalMotorTorques";
import { preparePhysicalSupportCollectorCollect } from "../physical-support/preparePhysicalSupportCollectorCollect";
import type { IAdvancePhysicalBalanceTrace } from "./IAdvancePhysicalBalanceTrace";
import { preparePhysicalBalanceDisturbance } from "./preparePhysicalBalanceDisturbance";
import { preparePhysicalBalanceHandoff } from "./preparePhysicalBalanceHandoff";
import { preparePhysicalBalancePlanImplementation } from "./preparePhysicalBalancePlanImplementation";
import { preparePhysicalBalanceRamp } from "./preparePhysicalBalanceRamp";
import { preparePhysicalBalanceSense } from "./preparePhysicalBalanceSense";
import { preparePhysicalBalanceSettleImplementation } from "./preparePhysicalBalanceSettleImplementation";
import { preparePhysicalBalanceStanceImplementation } from "./preparePhysicalBalanceStanceImplementation";
import { preparePhysicalBalanceSteps } from "./preparePhysicalBalanceSteps";
import { preparePhysicalBalanceSwingImplementation } from "./preparePhysicalBalanceSwingImplementation";

export function preparePhysicalBalanceAdvance(
  fixed: Pick<
    AutoMovieEnginePhysicalBalance.IAdvanceInput,
    | "world"
    | "body"
    | "profile"
    | "segments"
    | "colliders"
    | "policy"
    | "dt"
    | "gravity"
    | "floor"
    | "trace"
  >,
): (
  moment: Omit<
    AutoMovieEnginePhysicalBalance.IAdvanceInput,
    | "world"
    | "body"
    | "profile"
    | "segments"
    | "colliders"
    | "policy"
    | "dt"
    | "gravity"
    | "floor"
    | "trace"
  >,
) => AutoMovieEnginePhysicalBalance.IAdvanceResult {
  /*
   * Advance one body's generic recovery controller from actual floor manifolds.
   * Root tracking is withdrawn on unrecoverable support loss. Recovery requests
   * use the shared support-swing interpolator and bounded endpoint motors; their
   * completed placements remain offsets on subsequent authored goals, so the
   * planner and physical support do not snap apart at landing.
   *
   * The controller is a machine of phases, each a function from the state and the
   * body's readings (`physicalBalanceSense`) to the next state and its commands,
   * none writing its input, run in this order: authored handoff
   * (`physicalBalanceHandoff`), the stance feet's seating
   * (`physicalBalanceRamp`), the stance (`preparePhysicalBalanceStanceImplementation`), the plan
   * (`physicalBalancePlan`), the swing (`physicalBalanceSwing`) and settling
   * (`physicalBalanceSettle`). The swing's drives are applied here, and the
   * caller keeps the last phase's state.
   *
   * One machine serves every body whatever its contacts: the plan balances on the
   * planted contacts' hull, and a step out of a fall is the disturbance's
   * prepared response (`preparePhysicalDisturbanceSpan`), its inputs recorded
   * here on the substep after a stated push.
   */
  const { world, body, profile, segments, colliders, policy, dt, gravity } =
    fixed;
  const collect: ReturnType<
    typeof AutoMovieEnginePhysicalSupportCollector.prepareCollect
  > = preparePhysicalSupportCollectorCollect({
    world,
    body,
    profile,
    pattern: policy.pattern,
    segments,
    colliders,
    dt,
  });
  const { limbs, legMass, read }: AutoMovieEnginePhysicalBalance.IPreparedSense =
    preparePhysicalBalanceSense({
      profile,
      segments,
      policy,
      dt,
      gravity,
      floor: fixed.floor,
    });
  const trace: IAdvancePhysicalBalanceTrace = fixed.trace
    ? { trace: fixed.trace }
    : {};
  const handoffOf: ReturnType<typeof preparePhysicalBalanceHandoff> = preparePhysicalBalanceHandoff(
    fixed.trace,
  );
  const disturbanceOf: ReturnType<typeof preparePhysicalBalanceDisturbance> =
    preparePhysicalBalanceDisturbance(profile, limbs);
  const stepsOf: ReturnType<typeof preparePhysicalBalanceSteps> = preparePhysicalBalanceSteps(
    limbs,
  );
  const rampOf: ReturnType<typeof preparePhysicalBalanceRamp> = preparePhysicalBalanceRamp(
    {
      limbs,
      weight: profile.mass * gravity,
      dt,
    },
  );
  const stanceOf: ReturnType<typeof preparePhysicalBalanceStanceImplementation> = preparePhysicalBalanceStanceImplementation(
    {
      profile,
      limbs,
      legMass,
      policy,
      gravity,
    },
  );
  const planOf: ReturnType<typeof preparePhysicalBalancePlanImplementation> = preparePhysicalBalancePlanImplementation(
    profile,
    fixed.trace,
  );
  const swingOf: ReturnType<typeof preparePhysicalBalanceSwingImplementation> = preparePhysicalBalanceSwingImplementation(
    {
      profile,
      segments,
      limbs,
      policy,
      gravity,
    },
  );
  const settleOf: ReturnType<typeof preparePhysicalBalanceSettleImplementation> = preparePhysicalBalanceSettleImplementation(
    {
      policy,
    },
  );
  const rigids: AutoMovieEngineXpbdBody[] = limbs.map(
    (
      limb: AutoMovieEnginePhysicalBalanceTypes.ILimb,
    ): AutoMovieEngineXpbdBody =>
      segments[physicalSegmentIndex(profile, limb.bone)]!,
  );
  const accumulates: ReturnType<
    typeof prepareAccumulatePhysicalMotorTorques
  >[] = limbs.map((limb: AutoMovieEnginePhysicalBalanceTypes.ILimb) =>
    prepareAccumulatePhysicalMotorTorques({
      profile,
      chain: limb.chain,
      carrier: limb.bone,
    }),
  );
  return (
    input: Omit<
      AutoMovieEnginePhysicalBalance.IAdvanceInput,
      | "world"
      | "body"
      | "profile"
      | "segments"
      | "colliders"
      | "policy"
      | "dt"
      | "gravity"
      | "floor"
      | "trace"
    >,
  ): AutoMovieEnginePhysicalBalance.IAdvanceResult => {
    const t: number = input.time;
    const supports: readonly IAutoMovieCollectPhysicalSupports.ISupport[] =
    input.supports ?? collect(input.contacts, t);
    const sense: AutoMovieEnginePhysicalBalanceTypes.ISense = read({
      targets: input.targets,
      ...(input.velocities ? { velocities: input.velocities } : {}),
      ...(input.unavailable ? { unavailable: input.unavailable } : {}),
      time: t,
      supports,
      ...(input.command ? { command: input.command } : {}),
    });
    const handoff: IAutoMoviePhysicalRecoveryState = handoffOf({
      state: input.state,
      ...(input.unavailable ? { unavailable: input.unavailable } : {}),
      time: t,
    });

  // A stated disturbance's first push: the body's response prepared once from
  // the state just after it, its inputs recorded for a resume
  // (`preparePhysicalDisturbanceSpan`); the caller plays it.
    const handed: IAutoMoviePhysicalRecoveryState = input.disturbance
      ? { ...handoff, span: disturbanceOf(handoff, sense, input.disturbance) }
      : handoff;

  // The steps under way, each with its limb's place, for every phase after.
    const steps: AutoMovieEnginePhysicalBalance.ILimbStep[] = stepsOf(handed);
    const seated: IAutoMoviePhysicalRecoveryState = rampOf({
      state: handed,
      sense,
      steps,
    });
    const stance: AutoMovieEnginePhysicalBalance.IStance = stanceOf({
      state: seated,
      sense,
    });
    const plan: AutoMovieEnginePhysicalBalance.IPlanResult = planOf({
      state: seated,
      sense,
      stance,
    });
    const swing: AutoMovieEnginePhysicalBalance.ISwingResult = swingOf({
      state: plan.state,
      sense,
      steps,
      ...trace,
    });

  // Keep recovery forces on the declared actuator path, including internal
  // actuation.
    let actuation: AutoMovieEnginePhysicalBalance.IAdvanceResult["actuation"] = input.actuation;
    for (const drive of swing.drives)
    if (actuation)
      actuation = accumulates[drive.limb]!({
        segments,
        point: drive.point,
        force: drive.force,
        torque: { x: 0, y: 0, z: 0 },
        reverse: false,
        torques: actuation,
      });
    else rigids[drive.limb]!.addForceAtPoint(drive.force, drive.point);
    const settled: AutoMovieEnginePhysicalBalance.ISettleResult = settleOf({
      state: swing.state,
      sense,
      goals: { ...plan.goals, ...swing.goals },
      assessment: plan.assessment,
    });
    return {
      rootStrength: settled.rootStrength,
      ...(settled.rootShift ? { rootShift: settled.rootShift } : {}),
      state: settled.state,
      goals: settled.goals,
      ...(swing.path ? { swing: swing.path } : {}),
      ...(actuation ? { actuation } : {}),
    };
  };
}
