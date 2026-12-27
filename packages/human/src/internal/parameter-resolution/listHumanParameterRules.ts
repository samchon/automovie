import { HUMAN_PARAMETER_FIELDS } from "./HUMAN_PARAMETER_FIELDS";
import type { IHumanParameterRule } from "./IHumanParameterRule";

/**
 * List the rule of each field below a group, a group's own fields in its place.
 *
 * @param group Path of the group, from which the fields are named, or `""` for all.
 */
export function listHumanParameterRules(
  group: string,
): readonly (readonly [field: string, rule: IHumanParameterRule])[] {
  const prefix: string = group === "" ? "" : `${group}.`;
  const visit = (
    fields: Readonly<Record<string, IHumanParameterRule>>,
    path: string,
  ): (readonly [string, IHumanParameterRule])[] =>
    Object.entries(fields).flatMap(([key, rule]) =>
      rule.type === "group"
        ? visit(rule.fields, `${path}${key}.`)
        : [[path + key, rule] as const],
    );
  return visit(HUMAN_PARAMETER_FIELDS, "").flatMap(([field, rule]) =>
    field.startsWith(prefix)
      ? [[field.slice(prefix.length), rule] as const]
      : [],
  );
}
