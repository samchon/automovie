import type { IAutoMovieMeshMorphTarget, IAutoMovieRigChannel } from "@automovie/interface";

import { HUMAN_CALF_BELLIES } from "./HUMAN_CALF_BELLIES";

/**
 * Recruit a share of the remaining effort of each fitted belly.
 * For posture effort p and voluntary recruitment a, the two weights
 * add to p(1-a) + a. Both terms share the same balanced sparse rows.
 * The ankle and knee still drive the original effort at zero input.
 */
export function activateHumanCalves(
  targets: readonly IAutoMovieMeshMorphTarget[],
): IAutoMovieMeshMorphTarget[] {
  return targets.flatMap((target): IAutoMovieMeshMorphTarget[] => {
    const name = target.name + "_activation";
    const { weight, ...shape } = target;
    return [{
      ...target,
      weight: {
        factors: [...weight!.factors, {
          coordinate: { of: name },
          curve: { points: [{ source: 0, output: 1 }, { source: 1, output: 0 }] },
        }],
      },
    }, { ...shape, name }];
  });
}

export namespace activateHumanCalves {
  /** Voluntary shares on the two gastrocnemius heads and the soleus of each leg. */
  export const channels: readonly IAutoMovieRigChannel[] = ["left", "right"].flatMap((side) =>
    HUMAN_CALF_BELLIES.map(({ name }): IAutoMovieRigChannel => ({
      id: `${side}LowerLeg_${name}_activation`, unit: "share", range: { least: 0, most: 1 }, rest: 0,
    })),
  );
}
