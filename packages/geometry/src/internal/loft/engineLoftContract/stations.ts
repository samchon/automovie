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
  if (!Number.isFinite(least) || least <= 0)
    throw new Error(
      `${producer}: a station list needs a positive least step, not ${least}`,
    );
  if (values.length < 2)
    throw new Error(
      `${producer}: a station list needs two stations, not ${values.length}`,
    );
  for (let k: number = 0; k < values.length; k++) {
    const v: number = values[k]!;
    if (!Number.isFinite(v))
      throw new Error(
        `${producer}: layer ${k} station is not finite (${v})`,
      );
    if (k > 0 && !(v - values[k - 1]! >= least))
      throw new Error(
        `${producer}: layer ${k} stands ${v - values[k - 1]!} mm over layer ${k - 1}; stations must rise by at least ${least} mm`,
      );
  }
  return values as IAutoMovieLoftContract.IStations;
}
