import type { IModelForm } from "./IModelForm";
import type { IModelMember } from "./IModelMember";

/**
 * The ids a placed part or line is published under: its own for one solid or
 * surface, numbered ones for several solids, and prefixed ones for a nested
 * model.
 */
export function publishModelIds(member: IModelMember): string[] {
  const form: IModelForm = member.form!;
  if (form.nested !== null)
    return form.nested.model.parts.map((part): string => `${member.id}/${part.id}`);
  return form.solids.length > 1
    ? form.solids.map((_, i: number): string => `${member.id}-${i}`)
    : [member.id];
}
