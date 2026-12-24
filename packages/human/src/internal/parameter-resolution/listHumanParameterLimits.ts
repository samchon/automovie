import { HUMAN_PARAMETER_FIELDS } from "./HUMAN_PARAMETER_FIELDS";
import type { IHumanParameterRule } from "./IHumanParameterRule";

/** List the numeric fields below a group with the limits that admission applies. */
export function listHumanParameterLimits(
  group: string,
): Readonly<Record<string, { readonly minimum: number; readonly maximum: number }>> {
  const limits: Record<string, { readonly minimum: number; readonly maximum: number }> = {};
  function visit(
    fields: Readonly<Record<string, IHumanParameterRule>>,
    path: string,
  ): void {
    for (const [key, rule] of Object.entries(fields)) {
      const field: string = path === "" ? key : `${path}.${key}`;
      if (rule.type === "group") visit(rule.fields, field);
      else if (rule.type === "range")
        limits[field] = { minimum: rule.min, maximum: rule.max };
    }
  }
  visit(HUMAN_PARAMETER_FIELDS, "");
  if (group === "") return limits;
  const prefix: string = group + ".";
  return Object.fromEntries(Object.entries(limits).flatMap(
    (
      [field, range],
    ): [string, { readonly minimum: number; readonly maximum: number }][] =>
      field.startsWith(prefix) ? [[field.slice(prefix.length), range]] : []));
}
