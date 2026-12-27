import type {
  IAutoMovieHumanError,
  IAutoMovieHumanParts,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { HUMAN_FEATURES } from "../profile-loft/face/HUMAN_FEATURES";
import { humanFeatureFactory } from "../profile-loft/face/humanFeatureFactory";
import type { HumanParameterForm } from "./HumanParameterForm";
import { copyHumanParameterForm } from "./copyHumanParameterForm";
import { humanParameterError } from "./humanParameterError";

const FORM: HumanParameterForm = {
  fields: {
    region: Object.keys(HUMAN_FEATURES),
    side: { optional: ["left", "right"] },
    factory: "string",
    revision: "string",
    profile: { optional: { list: "number" } },
  },
};

/** Keep each admitted side even when another selection in the same list fails. */
export function readHumanFeatureSelection(
  input: unknown,
  path: string,
  errors: IAutoMovieHumanError[],
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieHumanParts["features"] {
  if (!Array.isArray(input)) {
    errors.push(
      humanParameterError(
        "syntax",
        path,
        "a list of facial profiles",
        "Invalid facial profiles.",
      ),
    );
    return undefined;
  }
  const owners: Set<string> = new Set<string>();
  const rows: IAutoMovieHumanParts.IFeature[] = [];
  input.forEach((item: unknown, index: number): void => {
    const before: number = errors.length;
    const at: string = path + "." + index;
    const row: IAutoMovieHumanParts.IFeature = copyHumanParameterForm(item, FORM, at, errors) as IAutoMovieHumanParts.IFeature;
    if (errors.length !== before) return;
    const { region, side, factory, revision, profile } = row;
    const paired: boolean = HUMAN_FEATURES[region];
    if (side && !paired)
      errors.push(humanParameterError("constraint", at + ".side", "a central profile",
        "This profile spans the midline."));
    const installed: ReturnType<typeof humanFeatureFactory> = humanFeatureFactory(region, factory, factories);
    if (!installed)
      errors.push(humanParameterError("constraint", at + ".factory", "an installed " + region + " builder",
        "No " + region + " builder named " + factory + " is installed."));
    else if (!revision || revision !== installed.revision)
      errors.push(humanParameterError("constraint", at + ".revision", installed.revision,
        "The selected builder does not provide revision " + revision + "."));
    if (profile && (!profile.length || factory === "anatomical"))
      errors.push(humanParameterError("constraint", at + ".profile", "controls for a supplied builder",
        "Only a supplied builder takes profile controls."));
    if (errors.length !== before) return;
    const sides: readonly (typeof side)[] = paired && !side ? ["left", "right"] as const : [side];
    const kept: (typeof side)[] = sides.filter((half: typeof side): boolean => !owners.has(region + "." + half));
    if (kept.length !== sides.length)
      errors.push(humanParameterError("constraint", at, "one profile per region and side",
        "An earlier selection already owns this profile."));
    if (!kept.length) return;
    for (const half of kept) owners.add(region + "." + half);
    rows.push(kept.length === sides.length ? row : Object.freeze({ ...row, side: kept[0] }));
  });
  return rows.length ? Object.freeze(rows) : undefined;
}
