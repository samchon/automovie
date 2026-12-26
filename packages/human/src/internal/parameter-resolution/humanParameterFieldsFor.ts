import type { IAutoMovieHumanPartFactories } from "../../model";
import { HUMAN_PARAMETER_FIELDS } from "./HUMAN_PARAMETER_FIELDS";
import type { IHumanParameterRecord } from "./IHumanParameterRecord";
import { readHumanEarSelection } from "./readHumanEarSelection";
import { readHumanSectionSelection } from "./readHumanSectionSelection";

/** Bind only the part readers. The measurement grammar is shared unchanged. */
export function humanParameterFieldsFor(
  factories?: IAutoMovieHumanPartFactories,
): typeof HUMAN_PARAMETER_FIELDS {
  if (!factories?.ears && !factories?.sections) return HUMAN_PARAMETER_FIELDS;
  const { design } = HUMAN_PARAMETER_FIELDS;
  const { parts } = design.fields;
  const { ears } = parts.fields;
  const read: IHumanParameterRecord["read"] = (input, path, errors) =>
    readHumanEarSelection(input, path, errors, factories);
  const fields = {
    left: { ...ears.fields.left, read },
    right: { ...ears.fields.right, read },
  };
  const section: IHumanParameterRecord["read"] = (input, path, errors) =>
    readHumanSectionSelection(input, path, errors, factories);
  const selected = { ...parts, fields: {
    ...parts.fields,
    ears: { ...ears, fields },
    sections: { ...parts.fields.sections, read: section },
  } };
  return {
    ...HUMAN_PARAMETER_FIELDS,
    design: { ...design, fields: { ...design.fields, parts: selected } },
  };
}
