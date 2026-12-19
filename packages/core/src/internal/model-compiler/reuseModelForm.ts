import type { IModelContext } from "./IModelContext";
import type { IModelForm } from "./IModelForm";
import { keyModelShape } from "./keyModelShape";

/**
 * Reuse the form of a laid shape under the whole resolved input it reads.
 *
 * Independent shapes key their declared data directly. A laid shape can read
 * placed points, lengths, sections or another part's measured geometry, so its
 * key holds those resolved values themselves rather than names or identity
 * marks; the array wrapper keeps the key apart from every declared shape's
 * object key. Behavior-affecting booleans are part of that content text even
 * though the form cost accounting excludes control metadata.
 */
export function reuseModelForm(
  context: IModelContext,
  service: string,
  input: object,
  compute: () => IModelForm,
): IModelForm {
  const key: string = keyModelShape(["laid", service, input]);
  const known: IModelForm | undefined = context.forms.get(key);
  if (known !== undefined) return known;
  const form: IModelForm = compute();
  context.forms.set(key, form);
  return form;
}
