import type {
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePlanPhysicalRootSupportTargets,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareRebasePhysicalTargets,
} from "../physical-joint-targets/prepareRebasePhysicalTargets";
import {
  preparePhysicalSupportPoint,
} from "../physical-shape-reads/preparePhysicalSupportPoint";
import {
  preparePlanPhysicalSupportTargets,
} from "./preparePlanPhysicalSupportTargets";

export function preparePlanPhysicalRootSupportTargets(
  body: IAutoMoviePlanPhysicalRootSupportTargets.IInput["body"],
  root: string,
): (
  input: Pick<
    IAutoMoviePlanPhysicalRootSupportTargets.IInput,
    "targets" | "excluded"
  >,
  pose: IAutoMovieRigidTransform,
) => Record<string, IAutoMovieRigidTransform> {
  /*
   * Correct support joint goals for the root's actual placement, so root tracking
   * error does not become foot sliding.
   */
  const policy: NonNullable<
    IAutoMoviePhysicalSimulationInput.IBody["supportTracking"]
  > = body.supportTracking!;
  const chained: typeof policy.pattern.limbs = policy.pattern.limbs.filter(
    (limb: (typeof policy.pattern.limbs)[number]): boolean =>
      limb.chain.length >= 2,
  );
  const points: readonly ((
    pose: IAutoMovieRigidTransform,
  ) => IAutoMovieVector3)[] = chained.map((limb) =>
    preparePhysicalSupportPoint(limb.localPoint),
  );
  const iterations: number = policy.iterations ?? 24;
  const tolerance: number = policy.tolerance ?? 0.001;
  const rebase: ReturnType<
    typeof prepareRebasePhysicalTargets
  > = prepareRebasePhysicalTargets(root);
  function preparePlan(
    limbs: typeof policy.pattern.limbs,
  ): ReturnType<
    typeof preparePlanPhysicalSupportTargets
  > {
    return preparePlanPhysicalSupportTargets({
      profile: body.profile,
      pattern: { ...policy.pattern, limbs },
      iterations,
      tolerance,
    });
  }
  const whole: ReturnType<typeof preparePlan> = preparePlan(chained);
  return (
    input: Pick<
      IAutoMoviePlanPhysicalRootSupportTargets.IInput,
      "targets" | "excluded"
    >,
    pose: IAutoMovieRigidTransform,
  ): Record<string, IAutoMovieRigidTransform> => {
    const kept: readonly number[] = chained.flatMap((limb, index): number[] =>
      limb.chain.some(
        (bone: string): boolean => input.excluded?.includes(bone) ?? false,
      )
        ? []
        : [index],
    );
    if (!kept.length || iterations === 0) return input.targets;
    const goals: Record<string, IAutoMovieVector3> = Object.fromEntries(
      kept.map((index): [string, IAutoMovieVector3] => {
        const { bone } = chained[index]!;
        return [bone, points[index]!(input.targets[bone]!)];
      }),
    );
    const plan: ReturnType<typeof preparePlan> =
      kept.length === chained.length
        ? whole
        : preparePlan(kept.map((index) => chained[index]!));
    return plan({
      targets: rebase(input.targets, pose),
      goals,
      maximumRootDrop: 0,
    }).targets;
  };
}
