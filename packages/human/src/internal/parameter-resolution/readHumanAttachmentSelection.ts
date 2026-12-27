import type {
  IAutoMovieHumanAppearance,
  IAutoMovieHumanError,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { copyHumanParameterForm } from "./copyHumanParameterForm";
import { humanParameterError } from "./humanParameterError";

const FORM = {
  fields: {
    region: ["scalp", "brow", "lash"],
    side: { optional: ["left", "right"] },
    factory: "string",
    revision: "string",
  },
} as const;

/** Read only the selected implementations and retain unaffected sides. */
export function readHumanAttachmentSelection(
  input: unknown,
  path: string,
  errors: IAutoMovieHumanError[],
  factories?: IAutoMovieHumanPartFactories,
): IAutoMovieHumanAppearance["attachments"] {
  if (!Array.isArray(input)) {
    errors.push(
      humanParameterError(
        "syntax",
        path,
        "a list of attachments",
        "Invalid attachment choices.",
      ),
    );
    return undefined;
  }
  const result: IAutoMovieHumanAppearance.IAttachment[] = [];
  const owners = new Set<string>();
  const entries = factories?.attachments;
  input.forEach((item: unknown, index: number) => {
    const start = errors.length;
    const at = path + "." + index;
    const choice = copyHumanParameterForm(item, FORM, at, errors) as IAutoMovieHumanAppearance.IAttachment;
    if (errors.length !== start) return;
    const { region, side, factory, revision } = choice;
    const slot = side ? region + "." + side : region;
    if ((region === "scalp") !== (side === undefined))
      errors.push(humanParameterError("constraint", at + ".side",
        "one side for a brow or lashes and none for the scalp", "This attachment has no such side."));
    const builder = entries && Object.hasOwn(entries, factory) ? entries[factory] : undefined;
    if (builder?.region !== region)
      errors.push(humanParameterError("constraint", at + ".factory", "an installed " + region + " builder",
        `No ${region} builder named ${factory} is installed.`));
    else if (!revision || revision !== builder.revision)
      errors.push(humanParameterError("constraint", at + ".revision", builder.revision,
        `The ${factory} builder does not provide revision ${revision}.`));
    if (owners.has(slot))
      errors.push(humanParameterError("constraint", at, "one choice per attachment",
        "An earlier assignment already owns this attachment."));
    if (errors.length !== start) return;
    owners.add(slot);
    result.push(choice);
  });
  return result.length ? Object.freeze(result) : undefined;
}
