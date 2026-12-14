import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePose,
} from "@automovie/interface";

import type { ILimb } from "./prepare-chain-fit/ILimb";
import type { ILimbOptions } from "./prepare-chain-fit/ILimbOptions";

/**
 * The fit request a limb's source pose and goal options make: the reference
 * becomes a reference pose holding the chain's two records, as the fit's
 * solvers read it, and its weight the request's when given.
 *
 * @param source The limb, with merged clinical axes.
 * @param pose The source pose.
 * @param options The goal options, without the caller's resolved frames.
 * @returns The request without a target.
 */
export function chainFitLimbRequest(
  source: ILimb,
  pose: IAutoMoviePose,
  { reference, ...goal }: Omit<ILimbOptions, "authored">,
): Omit<IAutoMovieFitChainToTargetProps, "target"> {
  return {
    ...source,
    pose,
    ...goal,
    ...(reference === undefined
      ? {}
      : {
          referencePose: {
            ...pose,
            joints: [reference.upper, reference.lower],
          },
          ...(reference.weight === undefined
            ? {}
            : { referenceWeight: reference.weight }),
        }),
  };
}
