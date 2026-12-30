import type { IAutoMovieLoftContract } from "@automovie/interface";

/**
 * Admit a station list rising by at least a least step.
 *
 * Throws naming the producer for a nonpositive step, fewer than two stations or
 * a smaller rise.
 */
export function stations(
  producer: string,
  values: readonly number[],
  least: number,
): IAutoMovieLoftContract.IStations {
  if (least <= 0)
    throw new Error(
      `${producer}: a station list needs a positive least step, not ${least}`,
    );
  if (values.length < 2)
    throw new Error(
      `${producer}: a station list needs two stations, not ${values.length}`,
    );
  let previous: number = values[0]!;
  for (let k: number = 1; k < values.length; k++) {
    const v: number = values[k]!;
    const step: number = v - previous;
    previous = v;
    // Distant stations can overflow the step.
    if (step >= least && step !== Infinity) continue;
    throw new Error(
      `${producer}: layer ${k} stands ${step} mm over layer ${k - 1}; stations must rise by at least ${least} mm`,
    );
  }
  return values as IAutoMovieLoftContract.IStations;
}
