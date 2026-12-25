import { listHumanParameterRules } from "./listHumanParameterRules";

/** List the numeric fields below a group with the limits that admission applies. */
export function listHumanParameterLimits(
  group: string,
): Readonly<Record<string, { readonly minimum: number; readonly maximum: number }>> {
  return Object.fromEntries(
    listHumanParameterRules(group).flatMap(([field, rule]) =>
      rule.type === "range"
        ? [[field, { minimum: rule.min, maximum: rule.max }]]
        : [],
    ),
  );
}
