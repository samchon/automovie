import type { IAutoMovieModelElement } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { shellMatter } from "../model-runtime/shellMatter";
import { thinShells } from "../model-runtime/thinShells";

/**
 * What each form of a part is made of, in the order of the forms: the whole solid, its
 * wall, or a surface alone.
 */
export function partMatter(
  forms: readonly IModelForm[],
  hollow: IAutoMovieModelElement["hollow"],
  name: string,
): readonly ReturnType<typeof shellMatter>[] {
  if (hollow === undefined || forms.length === 0) return forms;
  if (hollow === true) return thinShells(forms, name);
  if (forms.length > 1)
    throw new RangeError(`The hollow part ${name} is no single convex solid`);
  return [shellMatter(forms[0]!, hollow, name)];
}
