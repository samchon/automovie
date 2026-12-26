import type { IAutoMovieHumanError, IAutoMovieHumanParts } from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { humanEarFactory } from "../profile-loft/face/humanEarFactory";
import { copyHumanParameterForm } from "./copyHumanParameterForm";
import { humanParameterError } from "./humanParameterError";

/** Read one side independently so a fault cannot discard the other ear. */
export function readHumanEarSelection(
  input: unknown,
  path: string,
  errors: IAutoMovieHumanError[],
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieHumanParts.IEar | undefined {
  const before: number = errors.length;
  const selection: unknown = copyHumanParameterForm(input, {
    fields: {
      factory: "string",
      revision: "string",
      reach: { optional: { list: "number" } },
    },
  }, path, errors);
  if (errors.length !== before) return undefined;
  const ear: IAutoMovieHumanParts.IEar = selection as IAutoMovieHumanParts.IEar;
  const { factory, revision, reach } = ear;
  const entry = humanEarFactory(factory, factories);
  if (!entry)
    errors.push(humanParameterError("constraint", path + ".factory", "an installed ear factory",
      `No ear factory named ${factory} is installed.`));
  else {
    if (!revision || revision !== entry.revision)
      errors.push(humanParameterError("constraint", path + ".revision", entry.revision,
        `The ${factory} ear factory does not provide revision ${revision}.`));
    if (!entry.outline && reach !== undefined)
      errors.push(humanParameterError("constraint", path + ".reach", "no outline",
        `The ${factory} ear factory supplies its own contour.`));
    if (entry.outline && (!reach || reach.length < 3))
      errors.push(humanParameterError("constraint", path + ".reach", "at least three radii",
        "A closed outline needs at least three directions."));
  }
  if (reach) {
    const widest: number = reach.reduce((high, r) => r > high ? r : high, 0);
    for (const [index, radius] of reach.entries()) {
      const share: number = radius / widest;
      if (share > 0 && share <= 1) continue;
      errors.push(humanParameterError("measurement", path + ".reach." + index, "a positive radius relative to the largest",
        "The outline must enclose the concha at every turn.", radius));
    }
  }
  return errors.length === before ? ear : undefined;
}
