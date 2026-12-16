import type { IHumanDigitRootSetParams } from "./IHumanDigitRootSetParams";
import type { IHumanDigitRootSpec } from "./IHumanDigitRootSpec";
import { validateHumanDigitRootSpec } from "./validateHumanDigitRootSpec";

/**
 * Look up and validate a digit's root-attachment specification from an
 * injected limb digit-root preset table.
 */
export function resolveHumanDigitRoot(
  digit: string,
  limb: "arm" | "leg",
  params: IHumanDigitRootSetParams,
): IHumanDigitRootSpec {
  let found: IHumanDigitRootSpec | undefined;
  for (const entry of params[limb]) {
    if (entry.digit !== digit) continue;
    if (found !== undefined) throw new Error("duplicate digit root " + digit);
    found = entry;
  }
  if (found === undefined)
    throw new Error("digit root set has no entry for " + digit);
  validateHumanDigitRootSpec(found);
  return found;
}
