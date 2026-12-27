import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParts,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { HUMAN_SECTION_PARTS } from "../profile-loft/limb/HUMAN_SECTION_PARTS";
import { humanSectionFactory } from "../profile-loft/limb/humanSectionFactory";
import type { HumanParameterForm } from "./HumanParameterForm";
import { copyHumanParameterForm } from "./copyHumanParameterForm";
import { humanParameterError } from "./humanParameterError";

const FORM: HumanParameterForm = {
  fields: {
    region: Object.keys(HUMAN_SECTION_PARTS),
    side: { optional: ["left", "right"] },
    factory: "string",
    revision: "string",
    profile: { optional: { list: "number" } },
  },
};

/** Admit each region separately and keep the first valid choice for each side. */
export function readHumanSectionSelection(
  input: unknown,
  path: string,
  errors: IAutoMovieHumanError[],
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieHumanParts["sections"] {
  if (!Array.isArray(input)) {
    errors.push(
      humanParameterError(
        "syntax",
        path,
        "a list of section choices",
        "Invalid sections.",
      ),
    );
    return undefined;
  }
  const owners = new Set<string>();
  const rows: IAutoMovieHumanParts.ISection[] = [];
  input.forEach((item: unknown, index: number): void => {
    const before: number = errors.length;
    const at: string = path + "." + index;
    const row = copyHumanParameterForm(item, FORM, at, errors) as IAutoMovieHumanParts.ISection;
    if (before !== errors.length) return;
    const { region, side, factory, revision, profile } = row;
    const paired = HUMAN_SECTION_PARTS[region] !== "trunk";
    if (side && !paired)
      errors.push(humanParameterError("constraint", at + ".side", "a central region",
        "A central section has a single contour."));
    const installed = humanSectionFactory(factory, factories);
    if (!installed)
      errors.push(humanParameterError("constraint", at + ".factory", "an installed section builder",
        `No section builder named ${factory} is installed.`));
    else if (!revision || revision !== installed.revision)
      errors.push(humanParameterError("constraint", at + ".revision", installed.revision,
        `The ${factory} section builder does not provide revision ${revision}.`));
    if (profile) {
      if (!profile.length || factory === "anatomical")
        errors.push(humanParameterError("constraint", at + ".profile", "samples for a supplied builder",
          "The anatomical builder uses only the measured contour."));
      for (const [i, sample] of profile.entries()) {
        if (sample > 0 && sample < Infinity) continue;
        errors.push(humanParameterError("measurement", at + ".profile." + i,
          "a positive scale", "Each sample must define a positive ellipse ratio.", sample));
      }
    }
    if (errors.length !== before) return;
    const sides = paired && !side ? ["left", "right"] as const : [side];
    const kept = sides.filter((one) => !owners.has(region + "." + one));
    if (kept.length !== sides.length)
      errors.push(humanParameterError("constraint", at, "one builder per region and side",
        "An earlier assignment already owns this section."));
    if (kept.length) {
      for (const one of kept) owners.add(region + "." + one);
      rows.push(kept.length === sides.length ? row : Object.freeze({ ...row, side: kept[0] }));
    }
  });
  return rows.length ? Object.freeze(rows) : undefined;
}
