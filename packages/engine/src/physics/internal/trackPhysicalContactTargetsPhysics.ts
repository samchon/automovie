import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePhysicalTargetInterval,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicsTrackingTypes } from "../AutoMovieEnginePhysicsTrackingTypes";
import {
  AutoMovieEnginePhysicalTargetInterval,
} from "../AutoMovieEnginePhysicalTargetInterval";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "../IAutoMovieEnginePhysicalBinding";
import type { IPhysicalContactTargetSeed } from "./IPhysicalContactTargetSeed";
import { preparePhysicalContactTargetSeed } from "./preparePhysicalContactTargetSeed";
import { readPhysicalScene } from "./readPhysicalScene";
import { trackPhysicalCoupledTargets } from "./trackPhysicalCoupledTargets";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * Resolve collider relationships once per cached interval from the actual
 * simultaneous scene. Only motor goals change; root/support forces have already
 * used their independently declared goals. A target in an admitted coupled
 * group takes its plan from one group fit, which `peers` lets read the other
 * members.
 */
export function trackPhysicalContactTargetsPhysics(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  body: IAutoMoviePhysicalSimulationInput.IBody,
  target: IAutoMoviePhysicalSimulationInput.ITarget,
  bound: IAutoMovieEnginePhysicalBinding,
  step: number,
  goals: Record<string, IAutoMovieSamplePhysicalTarget.IResult>,
  seconds: number,
  revision: number = 0,
  scene?: Record<string, Record<string, IAutoMovieRigidTransform>>,
  state?: IAutoMoviePhysicalRecoveryState,
  peers?: AutoMovieEnginePhysicsTrackingTypes.IContactTargetsPeers,
): Record<string, Record<string, IAutoMovieRigidTransform>> | undefined {
  if (
    (!target.bindings?.length &&
      !target.pointBounds?.length &&
      !body.selfAvoidance) ||
    (target.strength === 0 && body.mode.kind !== "kinematic")
  )
    return scene;
  const at: number = bound.ids.indexOf(body.id);
  let planned: IAutoMoviePhysicalTargetInterval.IPlan | undefined =
    bound.contactTargets[at];
  if (planned?.step !== step || planned.revision !== revision) {
    if (scene === undefined) scene = readPhysicalScene(bound);

    // A coupled member's plan is written with every other member's plan.
    if (target.coupledGroup !== undefined) {
      if (peers === undefined)
        throw new Error(
          "Coupled tracking requires every member's receipts and balance state.",
        );
      trackPhysicalCoupledTargets({
        input,
        body,
        target,
        bound,
        step,
        seconds,
        revision,
        scene,
        contacts: peers.contacts,
        recovery: peers.recovery,
      });
    } else {
      const seed: IPhysicalContactTargetSeed = preparePhysicalContactTargetSeed(
        body,
        target,
        bound,
        step,
        revision,
        scene,
      );
      bound.contactTargets[at] = AutoMovieEnginePhysicalTargetInterval.plan({
          step,
          revision,
          seconds,
          rate: input.rate,
          nativeRate: input.rate * input.substeps!,
          previous: planned,
          initial: seed.initial,
          targets: AutoMovieEnginePhysics.planPhysicalContactTargets({
            body: body.id,
            profiles: bound.profiles,
            targets: seed.targets,
            actual: { ...scene, [body.id]: seed.actual },
            bindings: target.bindings ?? [],
            pointBounds: target.pointBounds,
            selfAvoidance: body.selfAvoidance,
            supports: AutoMovieEnginePhysics.physicalContactSupportGoals(
              body,
              target,
              input.floor,
              input.contactTolerance!,
              step / input.rate,
              input.rate,
              step,
              state,
            ),
            geometry: bound.geometry!,
            floor: input.floor - input.contactTolerance!,
          }).targets,
      });
    }
    planned = bound.contactTargets[at]!;
  }
  Object.assign(goals, AutoMovieEnginePhysicalTargetInterval.sample(planned, seconds, input.rate));
  return scene;
}
