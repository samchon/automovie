import type { IModelContext } from "./IModelContext";
import type { IModelForm } from "./IModelForm";

/**
 * Reuse the form of a laid shape under the whole resolved input it reads.
 *
 * Independent shapes key their declared data directly. A laid shape can read
 * placed points, lengths, sections or another part's measured geometry, so its
 * key holds those resolved values themselves rather than names or identity
 * marks; the list wrapper keeps the key apart from every declared shape's
 * record. Behavior-affecting booleans are part of that content even though the
 * form cost accounting excludes control metadata.
 */
export function reuseModelForm(
  context: IModelContext,
  service: string,
  input: object,
  compute: () => IModelForm,
): IModelForm {
  return context.forms.reuse(["laid", service, input], compute);
}
