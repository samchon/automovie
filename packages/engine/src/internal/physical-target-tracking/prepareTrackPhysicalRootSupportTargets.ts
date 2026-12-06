import type {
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
import {
  preparePlanPhysicalRootSupportTargets,
} from "../physical-support-planning/preparePlanPhysicalRootSupportTargets";
import type {
  ITrackPhysicalRootSupportTargetsLimb,
} from "./ITrackPhysicalRootSupportTargetsLimb";
import { planPhysicalTargetInterval } from "../physical-target-interval/planPhysicalTargetInterval";
import { preparePhysicalTargetInterval } from "../physical-target-interval/preparePhysicalTargetInterval";

export function prepareTrackPhysicalRootSupportTargets(
  fixed: Pick<
    AutoMovieEnginePhysicsTrackingTypes.IRootSupportTargetsInput,
    "body" | "bound" | "rate" | "nativeRate"
  >,
  root: string,
): (
  input: Omit<
    AutoMovieEnginePhysicsTrackingTypes.IRootSupportTargetsInput,
    "body" | "bound" | "rate" | "nativeRate" | "goals"
  >,
) => AutoMovieEnginePhysics.ITrackPhysicalRootSupportTargetsResult | undefined {
  /*
   * Optional endpoint IK owns only chains disjoint from balance posture. Its
   * cached pose/twist endpoints survive native checkpoint continuation together.
   */
  const { body, bound, rate, nativeRate }: typeof fixed = fixed;
  const policy: IAutoMoviePhysicalSimulationInput.IBody["supportTracking"] =
    body.supportTracking;
  if (!policy || (policy.iterations ?? 24) === 0)
    return (): undefined => undefined;
  const at: number = bound.ids.indexOf(body.id);
  const limbs: readonly ITrackPhysicalRootSupportTargetsLimb[] =
    policy.pattern.limbs.map((limb): ITrackPhysicalRootSupportTargetsLimb => ({
      chain: limb.chain,
      bones: limb.chain
        .map((bone: string): number => bound.bones[at]!.indexOf(bone))
        .filter(
          (segment: number): boolean =>
            (bound.carriers[at]![segment] ?? -1) >= 0,
        )
        .flatMap(
          (segment: number): readonly string[] =>
            bound.descendants[at]![segment]!,
        ),
    }));
  const plan: ReturnType<
    typeof preparePlanPhysicalRootSupportTargets
  > = preparePlanPhysicalRootSupportTargets(
    body,
    root,
  );
  return (
    input: Omit<
      AutoMovieEnginePhysicsTrackingTypes.IRootSupportTargetsInput,
      "body" | "bound" | "rate" | "nativeRate" | "goals"
    >,
  ): AutoMovieEnginePhysics.ITrackPhysicalRootSupportTargetsResult | undefined => {
    if (
    !input.root.dynamic ||
    !Object.values(input.target.supportStrength ?? {}).some(
      (strength: number): boolean => strength > 0,
    )
  )
    return undefined;
    const prepared: IAutoMovieEnginePhysicalBinding.ISupportCoordinatesEntry =
    bound.supportCoordinates[at]!;
    const selected: readonly string[] =
    input.excluded.length === 0
      ? prepared.all
      : input.excluded === bound.posture[at]
        ? prepared.disjoint
        : limbs
            .filter(
              ({ chain }): boolean =>
                !chain.some((bone: string): boolean =>
                  input.excluded.includes(bone),
                ),
            )
            .flatMap(({ bones }): readonly string[] => bones)
            .filter((bone, index, list) => list.indexOf(bone) === index);
    if (!selected.length) return undefined;
    let fitted = bound.supportPlanned[at];
    if (fitted?.plan.step !== input.step || fitted.plan.revision !== input.revision) {
      const balance:
      | IAutoMovieEnginePhysicalBinding.IPlannedRecovery
      | undefined = bound.planned[at]?.plan;
      const targets: Record<string, IAutoMovieRigidTransform> =
      balance?.step === input.step && balance.revision === input.revision
        ? balance.targets
        : input.target.segments;
      const next = planPhysicalTargetInterval(
        {
          step: input.step,
          revision: input.revision,
          time: input.seconds,
          rate,
          nativeRate,
          previous: fitted?.plan,
          initial: body.targets[input.step - 1]!.segments,
          targets: plan(
            { targets, excluded: input.excluded },
            input.root.pose,
          ),
        },
        fitted?.sample,
      );
      fitted = preparePhysicalTargetInterval(next, rate);
    }
    return {
      planned: fitted!,
      goals: fitted!.sample(input.seconds, selected),
    };
  };
}
