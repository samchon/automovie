import type {
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePhysicalTargetInterval,
  IAutoMoviePoses,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type {
  IAutoMovieEnginePhysicalBinding,
} from "../IAutoMovieEnginePhysicalBinding";
import type { IPhysicalContactTargetSeed } from "./IPhysicalContactTargetSeed";
import { projectPhysicalTargets } from "./projectPhysicalTargets";

/*
 * Select one body's fit seed at a cached interval from its current plans. A
 * support or balance plan applies only at the same step and revision.
 */
export function preparePhysicalContactTargetSeed(
  body: IAutoMoviePhysicalSimulationInput.IBody,
  target: IAutoMoviePhysicalSimulationInput.ITarget,
  bound: IAutoMovieEnginePhysicalBinding,
  step: number,
  revision: number,
  scene: Readonly<Record<string, IAutoMoviePoses>>,
): IPhysicalContactTargetSeed {
  const at: number = bound.ids.indexOf(body.id);
  const root: string = bound.bones[at]![bound.order[at]![0]!]!;
  const authoredRoot: boolean =
    body.mode.kind === "kinematic" ||
    (target.dynamicSegments !== undefined &&
      !target.dynamicSegments.includes(root));
  if (authoredRoot)
    return {
      targets: target.segments,
      actual: { ...scene[body.id], [root]: target.segments[root]! },
      initial: projectPhysicalTargets(
        body.profile,
        body.targets[step - 1]!.segments,
      ).targets,
    };

  // Root forces already used these plans earlier in the same substep.
  const balance: IAutoMovieEnginePhysicalBinding.IPlannedRecovery | undefined =
    bound.planned[at];
  const support: IAutoMoviePhysicalTargetInterval.IPlan | undefined =
    bound.supportPlanned[at];
  const targets: Record<string, IAutoMovieRigidTransform> =
    support?.step === step && support.revision === revision
      ? support.targets
      : balance?.step === step && balance.revision === revision
        ? balance.targets
        : target.segments;
  return { targets, actual: scene[body.id]!, initial: scene[body.id]! };
}
