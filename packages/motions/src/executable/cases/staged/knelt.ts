import type { IStagedCase } from "./IStagedCase";
import { goesOn } from "./goesOn";
import { kneelCases } from "./kneelCases";

/**
 * The person `a` kneels down as in one of the cases of `kneelCases`, and then does something: the
 * hips are about 0.47 m behind the place on which the feet stood.
 *
 * @param way The knee alone, both knees with the thighs upright, or the seat on the heels.
 */
export function knelt(name: string, way: "one" | "both" | "sitBack", more: goesOn.IMore): IStagedCase {
  const shown: IStagedCase | undefined = kneelCases().find((one) => one.name === `kneel-${way}`);
  if (shown === undefined) throw new Error(`No case kneels in the way ${way}.`);
  return goesOn(name, shown, more);
}
