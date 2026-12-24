import { HUMAN_BONE_FORMS } from "./HUMAN_BONE_FORMS";
import type { IHumanBoneForm } from "./IHumanBoneForm";

/** Read the bone inside a link of a person on either side. A link that only carries skin has none. */
export function humanBoneForm(link: string): IHumanBoneForm | undefined {
  return HUMAN_BONE_FORMS[link.replace(/^(?:left|right)/u, "")];
}
