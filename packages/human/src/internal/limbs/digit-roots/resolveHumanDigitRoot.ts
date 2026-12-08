import type { IHumanDigitRootSetParams } from "./IHumanDigitRootSetParams";
import type { IHumanDigitRootSpec } from "./IHumanDigitRootSpec";
import { validateHumanDigitRootSpec } from "./validateHumanDigitRootSpec";

/**
 * Look up and validate a digit's root-attachment specification from an
 * injected limb digit-root preset table.
 */
export function resolveHumanDigitRoot(
  digit: string,
  params: IHumanDigitRootSetParams,
): IHumanDigitRootSpec {
  const found: IHumanDigitRootSpec | undefined =
    params.arm.find((entry: IHumanDigitRootSpec): boolean => entry.digit === digit) ??
    params.leg.find((entry: IHumanDigitRootSpec): boolean => entry.digit === digit);
  if (found === undefined)
    throw new Error("digit root set has no entry for " + digit);
  validateHumanDigitRootSpec(found);
  return found;
}
