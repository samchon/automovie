import type {
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePhysicalTargetInterval,
  IAutoMoviePoses,
  IAutoMovieProjectPhysicalTargets,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type {
  IAutoMovieEnginePhysicalBinding,
} from "../../physics/IAutoMovieEnginePhysicalBinding";
import type { IPhysicalContactTargetSeed } from "./IPhysicalContactTargetSeed";
import { prepareProjectPhysicalTargets } from "../physical-simulation/prepareProjectPhysicalTargets";

/**
 * Prepare one body's fit seeds, each selected at a cached interval from its
 * current plans. A support or balance plan applies only at the same step and
 * revision.
 * Parameter at: The body's position in the input.
 */
export function preparePhysicalContactTargetSeed(
  body: IAutoMoviePhysicalSimulationInput.IBody,
  at: number,
  bound: IAutoMovieEnginePhysicalBinding,
): (
  target: IAutoMoviePhysicalSimulationInput.ITarget,
  step: number,
  revision: number,
  scene: Readonly<Record<string, IAutoMoviePoses>>,
) => IPhysicalContactTargetSeed {
  const root: string = bound.bones[at]![bound.order[at]![0]!]!;
  const kinematic: boolean = body.mode.kind === "kinematic";
  const project: (
    authored: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ) => IAutoMovieProjectPhysicalTargets.IResult = prepareProjectPhysicalTargets(
    body.profile,
  );
  return (
    target: IAutoMoviePhysicalSimulationInput.ITarget,
    step: number,
    revision: number,
    scene: Readonly<Record<string, IAutoMoviePoses>>,
  ): IPhysicalContactTargetSeed => {
    const authoredRoot: boolean =
      kinematic ||
      (target.dynamicSegments !== undefined &&
        !target.dynamicSegments.includes(root));
    if (authoredRoot)
      return {
        targets: target.segments,
        actual: { ...scene[body.id], [root]: target.segments[root]! },
        initial: project(body.targets[step - 1]!.segments).targets,
      };

    // Root forces already used these plans earlier in the same substep.
    const balance:
      | IAutoMovieEnginePhysicalBinding.IPlannedRecovery
      | undefined = bound.planned[at]?.plan;
    const support: IAutoMoviePhysicalTargetInterval.IPlan | undefined =
      bound.supportPlanned[at]?.plan;
    const targets: Record<string, IAutoMovieRigidTransform> =
      support?.step === step && support.revision === revision
        ? support.targets
        : balance?.step === step && balance.revision === revision
          ? balance.targets
          : target.segments;
    return { targets, actual: scene[body.id]!, initial: scene[body.id]! };
  };
}
