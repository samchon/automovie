import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type {
  AutoMovieEnginePhysics,
} from "../../physics/AutoMovieEnginePhysics";
import type {
  AutoMovieEnginePhysicsTrackingTypes,
} from "../../physics/AutoMovieEnginePhysicsTrackingTypes";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../../physics/IAutoMovieEnginePhysicalBinding";
import type {
  IPhysicalContactTargetSeed,
} from "../physical-contact-targets/IPhysicalContactTargetSeed";
import type {
  IPhysicalContactTrackingBody,
} from "../physical-contact-tracking/IPhysicalContactTrackingBody";
import type {
  prepareTrackPhysicalCoupledTargets,
} from "../physical-contact-tracking/prepareTrackPhysicalCoupledTargets";
import type {
  prepareReadPhysicalScene,
} from "../physical-simulation/prepareReadPhysicalScene";
import {
  preparePlanPhysicalContactTargets,
} from "../physical-support-planning/preparePlanPhysicalContactTargets";
import { planPhysicalTargetInterval } from "../physical-target-interval/planPhysicalTargetInterval";
import { preparePhysicalTargetInterval } from "../physical-target-interval/preparePhysicalTargetInterval";

export function prepareTrackPhysicalContactTargets(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  prepared: IPhysicalContactTrackingBody,
  bound: IAutoMovieEnginePhysicalBinding,
  readScene: ReturnType<typeof prepareReadPhysicalScene>,
  trackCoupled: ReturnType<typeof prepareTrackPhysicalCoupledTargets> | undefined,
): (
  target: IAutoMoviePhysicalSimulationInput.ITarget,
  step: number,
  t: number,
  revision?: number,
  scene?: Record<string, Record<string, IAutoMovieRigidTransform>>,
  state?: IAutoMoviePhysicalRecoveryState,
  peers?: AutoMovieEnginePhysicsTrackingTypes.IContactTargetsPeers,
) => AutoMovieEnginePhysics.ITrackPhysicalContactTargetsResult {
  const { body, index: at, seed: seedAt, supports } = prepared;
  const { rate } = input;
  const nativeRate: number = rate * input.substeps!;
  const kinematic: boolean = body.mode.kind === "kinematic";
  const plan: ReturnType<
    typeof preparePlanPhysicalContactTargets
  > = preparePlanPhysicalContactTargets({
    body: body.id,
    profiles: bound.profiles,
    selfAvoidance: body.selfAvoidance,
    geometry: bound.geometry!,
    floor: input.floor - input.contactTolerance!,
  });
  return (
    target: IAutoMoviePhysicalSimulationInput.ITarget,
    step: number,
    t: number,
    revision: number = 0,
    scene?: Record<string, Record<string, IAutoMovieRigidTransform>>,
    state?: IAutoMoviePhysicalRecoveryState,
    peers?: AutoMovieEnginePhysicsTrackingTypes.IContactTargetsPeers,
  ): AutoMovieEnginePhysics.ITrackPhysicalContactTargetsResult => {
    if (
    (!target.bindings?.length &&
      !target.pointBounds?.length &&
      !body.selfAvoidance) ||
    (target.strength === 0 && !kinematic)
  )
    return { scene };
    let fitted = bound.contactTargets[at];
    let read: typeof scene = scene;
    if (fitted?.plan.step !== step || fitted.plan.revision !== revision) {
      const viewed: NonNullable<typeof scene> =
      scene ?? readScene();
      read = viewed;

    // A coupled member's plan is written with every other member's plan.
      if (target.coupledGroup !== undefined) {
        if (peers === undefined)
        throw new Error(
          "Coupled tracking requires every member's receipts and balance state.",
        );
        trackCoupled!(at, {
          target,
          step,
          t,
          revision,
          scene: viewed,
          contacts: peers.contacts,
          recovery: peers.recovery,
        });
        fitted = bound.contactTargets[at]!;
      } else {
        const seed: IPhysicalContactTargetSeed = seedAt(
          target,
          step,
          revision,
          viewed,
        );
        const next = planPhysicalTargetInterval({
        step,
        revision,
        time: t,
        rate,
        nativeRate,
        previous: fitted?.plan,
        initial: seed.initial,
        targets: plan({
          targets: seed.targets,
          actual: { ...viewed, [body.id]: seed.actual },
          bindings: target.bindings ?? [],
          pointBounds: target.pointBounds,
          supports: supports(target, step / rate, step, state),
        }).targets,
      }, fitted?.sample);
        fitted = preparePhysicalTargetInterval(next, rate);
      }
    }
    return {
      scene: read,
      planned: fitted,
      goals: fitted!.sample(t),
    };
  };
}
