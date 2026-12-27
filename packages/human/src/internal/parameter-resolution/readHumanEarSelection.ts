import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParts,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { humanEarFactory } from "../profile-loft/face/humanEarFactory";
import { copyHumanParameterForm } from "./copyHumanParameterForm";
import { humanParameterError } from "./humanParameterError";
import { readHumanEarPlate } from "./readHumanEarPlate";

/** Read one side independently so a fault cannot discard the other ear. */
export function readHumanEarSelection(
  input: unknown,
  path: string,
  errors: IAutoMovieHumanError[],
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieHumanParts.IEar | undefined {
  const before: number = errors.length;
  let plate: IAutoMovieHumanParts.IEar["plate"];
  if (
    typeof input === "object" &&
    input !== null &&
    !Array.isArray(input) &&
    Object.hasOwn(input, "plate")
  ) {
    const { plate: stated, ...selection } = input as Record<string, unknown>;
    if (stated !== undefined)
      plate = readHumanEarPlate(stated, path + ".plate", errors);
    input = selection;
  }
  const copied: number = errors.length;
  const selection: unknown = copyHumanParameterForm(
    input,
    {
      fields: {
        factory: "string",
        revision: "string",
        reach: { optional: { list: "number" } },
      },
    },
    path,
    errors,
  );
  if (errors.length !== copied) return undefined;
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
      errors.push(
        humanParameterError(
          "measurement",
          path + ".reach." + index,
          "a positive radius relative to the largest",
          "The outline must enclose the concha at every turn.",
          radius,
        ),
      );
    }
  }
  if (errors.length !== before) return undefined;
  return plate ? Object.freeze({ ...ear, plate }) : ear;
}
